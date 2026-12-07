import { DOWNLOAD_LINKS } from "@/lib/download-links";

/**
 * Info versi aplikasi Android. Diisi lewat environment server:
 *  APK_LATEST_VERSION_CODE  nomor build terbaru (angka, = nomor run workflow / versionCode)
 *  APK_DOWNLOAD_URL         (opsional) link APK; bawaannya link rilis terbaru GitHub yang juga dipakai landing page
 *  PLAY_STORE_URL           link Play Store (dipakai bila aplikasi terpasang dari Play)
 */
export type AppUpdateInfo = {
  latestVersionCode: number;
  downloadUrl: string | null;
  playStoreUrl: string | null;
};

const httpsOrNull = (v: string | undefined): string | null => {
  if (!v) return null;
  try {
    return new URL(v).protocol === "https:" ? v : null;
  } catch {
    return null;
  }
};

export const readAppUpdateInfo = (
  env: Record<string, string | undefined> = process.env,
): AppUpdateInfo => {
  const code = Number.parseInt(env.APK_LATEST_VERSION_CODE ?? "", 10);
  return {
    latestVersionCode: Number.isFinite(code) && code > 0 ? code : 0,
    downloadUrl: httpsOrNull(env.APK_DOWNLOAD_URL) ?? DOWNLOAD_LINKS.android,
    playStoreUrl: httpsOrNull(env.PLAY_STORE_URL),
  };
};

/** Pilih tujuan pembaruan: Play Store bila terpasang dari Play, selain itu APK. */
export const pickUpdateUrl = (
  info: AppUpdateInfo,
  installer: string,
): string | null => {
  const fromPlay = installer === "com.android.vending";
  return fromPlay
    ? (info.playStoreUrl ?? null)
    : (info.downloadUrl ?? info.playStoreUrl);
};

export const needsUpdate = (currentCode: number, info: AppUpdateInfo) =>
  info.latestVersionCode > currentCode;
