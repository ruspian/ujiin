import { describe, it, expect } from "vitest";
import { readAppUpdateInfo, pickUpdateUrl, needsUpdate } from "@/lib/app-update";

describe("app-update", () => {
  it("membaca env, menolak link non-https dan angka tidak valid", () => {
    expect(
      readAppUpdateInfo({
        APK_LATEST_VERSION_CODE: "12",
        APK_DOWNLOAD_URL: "https://x.id/a.apk",
        PLAY_STORE_URL: "http://play",
      }),
    ).toEqual({ latestVersionCode: 12, downloadUrl: "https://x.id/a.apk", playStoreUrl: null });
    expect(readAppUpdateInfo({ APK_LATEST_VERSION_CODE: "abc" }).latestVersionCode).toBe(0);
    expect(readAppUpdateInfo({}).latestVersionCode).toBe(0);
    expect(readAppUpdateInfo({}).downloadUrl).toMatch(/ujiin-siswa\.apk$/);
  });

  it("pembaruan hanya bila versi server lebih besar", () => {
    const info = readAppUpdateInfo({ APK_LATEST_VERSION_CODE: "5" });
    expect(needsUpdate(4, info)).toBe(true);
    expect(needsUpdate(5, info)).toBe(false);
    expect(needsUpdate(1, readAppUpdateInfo({}))).toBe(false);
  });

  it("memilih Play Store untuk pemasangan dari Play, APK untuk lainnya", () => {
    const info = {
      latestVersionCode: 9,
      downloadUrl: "https://x.id/a.apk",
      playStoreUrl: "https://play.google.com/store/apps/details?id=com.ujiin.exam",
    };
    expect(pickUpdateUrl(info, "com.android.vending")).toBe(info.playStoreUrl);
    expect(pickUpdateUrl(info, "")).toBe(info.downloadUrl);
    expect(pickUpdateUrl({ ...info, downloadUrl: null }, "")).toBe(info.playStoreUrl);
  });
});
