package com.ujiin.exam;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.MimeTypeMap;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

/**
 * Satu-satunya Activity. Aplikasi ini KHUSUS SISWA: hanya halaman login siswa,
 * dashboard siswa, dan ruang ujian yang bisa dibuka. Halaman guru/admin
 * diblokir di aplikasi (guru tetap memakai browser).
 *
 * Saat URL berada di /ujian/... aplikasi masuk "mode ujian" (lihat ExamGuard).
 */
public class MainActivity extends Activity {

    private static final String APP_UA = "UjiinApp/" + BuildConfig.VERSION_NAME;
    private static final String OFFLINE_URL = "file:///android_asset/offline.html";
    private static final int REQ_FILE = 4101;
    private static final int REQ_CAMERA = 4102;
    private PermissionRequest pendingCameraRequest;

    private WebView webView;
    private ExamGuard guard;
    private String baseHost;
    private static final String START_PATH = "/login-siswa";
    private static final String HOME_PATH = "/siswa";
    private String lastOnlineUrl = BuildConfig.BASE_URL + START_PATH;
    private ValueCallback<Uri[]> filePathCallback;

    /**
     * Target SDK 35+ memaksa tampilan edge-to-edge: konten WebView akan tertutup
     * status bar / navigasi / keyboard. Beri jarak sebesar bar yang terlihat
     * (saat ujian bar disembunyikan, jaraknya otomatis nol).
     */
    private void applySystemBarInsets() {
        if (android.os.Build.VERSION.SDK_INT < 30) return;
        webView.setOnApplyWindowInsetsListener((v, insets) -> {
            android.graphics.Insets bars = insets.getInsets(
                    android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.ime());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return android.view.WindowInsets.CONSUMED;
        });
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        baseHost = Uri.parse(BuildConfig.BASE_URL).getHost();

        guard = new ExamGuard(this);
        guard.restoreNotifications(); // sisa dari ujian yang terputus (app dimatikan paksa)

        setupWebView();
        webView.loadUrl(BuildConfig.BASE_URL + START_PATH);
    }

    /**
     * Membuat WebView baru. Dipakai saat onCreate dan saat proses render WebView
     * mati (crash / dimatikan sistem karena RAM habis): WebView lama tidak bisa
     * dipakai lagi dan harus diganti.
     */
    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void setupWebView() {
        webView = new WebView(this);
        webView.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(webView);
        applySystemBarInsets();

        // Tidak bisa diinspeksi lewat chrome://inspect
        WebView.setWebContentsDebuggingEnabled(false);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);          // asset:// tetap boleh (offline.html)
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setUserAgentString(s.getUserAgentString() + " " + APP_UA);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(webView, false);

        // Tahan-lama (pilih teks / menu konteks) dimatikan selama ujian
        webView.setOnLongClickListener(v -> guard.isActive());
        webView.setHapticFeedbackEnabled(false);

        webView.addJavascriptInterface(new NativeBridge(this, guard), "UjiinNative");
        webView.setWebViewClient(new UjiinClient());
        webView.setWebChromeClient(new UjiinChrome());
        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, length) ->
                handleDownload(url, mimeType));
        guard.attachWebView(webView);
    }

    // ------------------------------------------------------------ navigasi

    private boolean isOurHost(Uri uri) {
        return uri != null && baseHost != null && baseHost.equalsIgnoreCase(uri.getHost())
                && "https".equalsIgnoreCase(uri.getScheme());
    }

    /** Hanya halaman siswa yang boleh dibuka di aplikasi ini. */
    private static boolean isStudentPath(Uri uri) {
        String path = uri.getPath();
        if (path == null || path.isEmpty()) return false;
        return path.equals("/login-siswa") || path.startsWith("/login-siswa/")
                || path.equals("/siswa") || path.startsWith("/siswa/")
                || path.equals("/ujian") || path.startsWith("/ujian/")
                || path.equals("/panduan-siswa") || path.startsWith("/panduan-siswa/")
                // aset & API yang dipakai halaman siswa
                || path.startsWith("/_next/") || path.startsWith("/api/ujian/")
                || path.startsWith("/api/siswa/") || path.equals("/favicon.ico");
    }

    private static boolean isExamPath(String url) {
        if (url == null) return false;
        String path = Uri.parse(url).getPath();
        return path != null && (path.equals("/ujian") || path.startsWith("/ujian/"));
    }

    /** Masuk/keluar mode ujian sesuai URL. Dipanggil setiap URL berubah (termasuk SPA). */
    private void syncExamMode(String url) {
        // navigasi di dalam halaman (SPA) ke halaman non-siswa: kembalikan
        if (url != null && url.startsWith("https://")) {
            Uri u = Uri.parse(url);
            if (isOurHost(u) && !isStudentPath(u)) {
                webView.post(() -> webView.loadUrl(BuildConfig.BASE_URL + HOME_PATH));
                return;
            }
        }
        if (url != null && url.startsWith("https://") && isOurHost(Uri.parse(url))) {
            lastOnlineUrl = url;
        }
        // Halaman "tidak bisa terhubung" saat ujian: kunci layar jangan dilepas,
        // kalau tidak dialog kunci muncul lagi dan siswa bisa keluar saat sinyal putus.
        if (url != null && url.startsWith(OFFLINE_URL) && guard.isActive()) {
            return;
        }
        if (isExamPath(url)) {
            if (!guard.isActive() && !guard.enter()) {
                // perangkat tidak memenuhi syarat: kembali ke dashboard siswa
                webView.loadUrl(BuildConfig.BASE_URL + HOME_PATH);
            }
        } else {
            guard.exit();
        }
    }

    private void replaceWebView(WebView dead) {
        ViewGroup parent = (ViewGroup) dead.getParent();
        if (parent != null) parent.removeView(dead);
        dead.destroy();
        setupWebView();
        webView.loadUrl(lastOnlineUrl);
    }

    void retryLoad() {
        webView.loadUrl(lastOnlineUrl);
    }

    private final class UjiinClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if ("file".equals(uri.getScheme()) && uri.toString().startsWith("file:///android_asset/")) {
                return false;
            }
            if (isOurHost(uri)) {
                if (isStudentPath(uri)) return false;
                if (!guard.isActive()) {
                    Toast.makeText(MainActivity.this,
                            "Aplikasi ini khusus siswa. Guru/admin pakai browser.",
                            Toast.LENGTH_LONG).show();
                }
                view.post(() -> view.loadUrl(BuildConfig.BASE_URL + HOME_PATH));
                return true;
            }
            // Jangan pernah membuka situs lain di dalam / di luar app saat ujian
            if (!guard.isActive()) {
                Toast.makeText(MainActivity.this,
                        "Tautan ke situs lain diblokir", Toast.LENGTH_SHORT).show();
            }
            return true;
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap favicon) {
            syncExamMode(url);
        }

        @Override
        public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
            syncExamMode(url);
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            CookieManager.getInstance().flush();
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) {
                view.loadUrl(OFFLINE_URL);
            }
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request,
                                        WebResourceResponse errorResponse) {
            // Server sedang bermasalah (502/503 dst): tampilkan halaman dengan tombol
            // "Coba Lagi" daripada halaman error mentah tanpa jalan keluar.
            if (request.isForMainFrame() && errorResponse.getStatusCode() >= 500) {
                view.loadUrl(OFFLINE_URL);
            }
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            // WebView lama tidak bisa dipakai lagi: ganti dengan yang baru lalu muat
            // ulang. Jawaban sudah tersimpan di HP dan server.
            Toast.makeText(MainActivity.this,
                    "Halaman dimuat ulang. Jawaban Anda aman.", Toast.LENGTH_SHORT).show();
            replaceWebView(view);
            return true;
        }
    }

    private final class UjiinChrome extends WebChromeClient {
        @Override
        public void onPermissionRequest(final PermissionRequest request) {
            // Hanya kamera (scan QR), tidak saat ujian berlangsung; mikrofon/lokasi tetap ditolak.
            String[] res = request.getResources();
            boolean cameraOnly = res.length == 1
                    && PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res[0]);
            if (!cameraOnly || guard.isActive()) {
                request.deny();
                return;
            }
            runOnUiThread(() -> {
                if (checkSelfPermission(android.Manifest.permission.CAMERA)
                        == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    return;
                }
                if (pendingCameraRequest != null) pendingCameraRequest.deny();
                pendingCameraRequest = request;
                requestPermissions(new String[]{android.Manifest.permission.CAMERA}, REQ_CAMERA);
            });
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                         FileChooserParams params) {
            if (guard.isActive()) { // tidak boleh membuka berkas saat ujian
                callback.onReceiveValue(null);
                return true;
            }
            if (filePathCallback != null) filePathCallback.onReceiveValue(null);
            filePathCallback = callback;
            try {
                startActivityForResult(params.createIntent(), REQ_FILE);
            } catch (Exception e) {
                filePathCallback = null;
                callback.onReceiveValue(null);
                return false;
            }
            return true;
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        if (requestCode == REQ_CAMERA && pendingCameraRequest != null) {
            PermissionRequest req = pendingCameraRequest;
            pendingCameraRequest = null;
            if (grantResults.length > 0
                    && grantResults[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                req.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            } else {
                req.deny();
            }
            return;
        }
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE && filePathCallback != null) {
            filePathCallback.onReceiveValue(
                    WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            filePathCallback = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    // ------------------------------------------------------------- unduhan

    /** Ekspor Word/Excel dari web berupa blob: URL -> ubah ke base64 lalu simpan via NativeBridge. */
    private void handleDownload(String url, String mimeType) {
        if (guard.isActive()) return;
        if (url == null || !url.startsWith("blob:")) {
            Toast.makeText(this, "Jenis unduhan ini tidak didukung di aplikasi", Toast.LENGTH_LONG).show();
            return;
        }
        String type = (mimeType == null || mimeType.isEmpty()) ? "application/octet-stream" : mimeType;
        String ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(type);
        if (ext == null) ext = "bin";
        String name = "ujiin-" + System.currentTimeMillis() + "." + ext;

        String js = "(function(){var x=new XMLHttpRequest();x.open('GET'," + JSONObject.quote(url)
                + ",true);x.responseType='blob';x.onload=function(){var r=new FileReader();"
                + "r.onloadend=function(){var d=String(r.result).split(',')[1]||'';"
                + "UjiinNative.saveFile(" + JSONObject.quote(name) + "," + JSONObject.quote(type)
                + ",d);};r.readAsDataURL(x.response);};x.send();})();";
        webView.evaluateJavascript(js, null);
    }

    // ----------------------------------------------------------- lifecycle

    @Override
    public void onBackPressed() {
        if (guard.isActive()) return; // tombol back dimatikan selama ujian
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        webView.onResume();
        guard.onResume();
    }

    @Override
    protected void onPause() {
        guard.onPause();
        CookieManager.getInstance().flush();
        super.onPause();
        // WebView sengaja TIDAK di-pause saat ujian agar timer & heartbeat web tetap jalan
        if (!guard.isActive()) webView.onPause();
    }

    @Override
    protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        guard.onUserLeaveHint();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        guard.onWindowFocusChanged(hasFocus);
    }

    @Override
    public void onMultiWindowModeChanged(boolean isInMultiWindowMode, Configuration newConfig) {
        super.onMultiWindowModeChanged(isInMultiWindowMode, newConfig);
        guard.onMultiWindowModeChanged(isInMultiWindowMode);
    }

    @Override
    public void onPictureInPictureModeChanged(boolean isInPictureInPictureMode, Configuration newConfig) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig);
        guard.onPictureInPictureModeChanged(isInPictureInPictureMode);
    }

    @Override
    protected void onDestroy() {
        guard.exit();
        if (webView != null) {
            webView.removeJavascriptInterface("UjiinNative");
            webView.destroy();
        }
        super.onDestroy();
    }
}
