// Uji beban alur ujian lengkap: login -> mulai ujian -> simpan jawaban + heartbeat -> kumpulkan.
// Jalankan terhadap server UJI (bukan produksi). Panduan: docs/LOAD-TESTING.md
//
//   k6 run -e BASE_URL=https://staging.example.com -e EXAM_ID=xxx -e EXAM_TOKEN=ABC123 \
//          -e USERS_FILE=users.json -e VUS=300 testing/load-testing/exam-flow.js
//
// users.json: [{"nisn":"...","password":"..."}, ...]  (satu akun per virtual user)
import http from "k6/http";
import { check, sleep, group } from "k6";
import { SharedArray } from "k6/data";
import { Counter } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";
const EXAM_ID = __ENV.EXAM_ID;
const EXAM_TOKEN = __ENV.EXAM_TOKEN || "";
const VUS = parseInt(__ENV.VUS || "100", 10);
const EXAM_SECONDS = parseInt(__ENV.EXAM_SECONDS || "300", 10); // lama "mengerjakan" per siswa
const HEARTBEAT_EVERY = 60; // detik, samakan dengan interval aplikasi
const SAVE_EVERY = 20; // detik, kira-kira ganti jawaban

const users = new SharedArray("users", () => JSON.parse(open(__ENV.USERS_FILE || "./users.json")));
const failedSteps = new Counter("failed_steps");

export const options = {
  scenarios: {
    siswa: {
      executor: "ramping-vus",
      stages: [
        { duration: "1m", target: VUS }, // masuk bertahap
        { duration: `${EXAM_SECONDS + 120}s`, target: VUS },
        { duration: "20s", target: 0 },
      ],
      gracefulRampDown: "60s",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.02"],
    http_req_duration: ["p(95)<2000"],
    failed_steps: ["count<10"],
  },
};

const json = { headers: { "Content-Type": "application/json" } };
const sync = (body) => http.post(`${BASE_URL}/api/ujian/sync`, JSON.stringify(body), json);

export default function () {
  if (!EXAM_ID) throw new Error("EXAM_ID wajib diisi");
  const user = users[(__VU - 1) % users.length];

  let attemptId;
  group("login", () => {
    const res = http.post(
      `${BASE_URL}/api/login-test`,
      JSON.stringify({ nisn: user.nisn, passwordInput: user.password }),
      json,
    );
    const ok = check(res, { "login 200": (r) => r.status === 200, "login sukses": (r) => r.json("success") === true });
    if (!ok) failedSteps.add(1);
  });

  group("mulai ujian", () => {
    const res = http.post(
      `${BASE_URL}/api/login-test/start`,
      JSON.stringify({ examId: EXAM_ID, token: EXAM_TOKEN }),
      json,
    );
    attemptId = res.status === 200 ? res.json("attemptId") : undefined;
    if (!check(res, { "start sukses": () => !!attemptId })) failedSteps.add(1);
  });
  if (!attemptId) return;

  const answers = {};
  const end = Date.now() + EXAM_SECONDS * 1000;
  let seq = 0;
  let sinceSave = 0;
  let sinceBeat = 0;
  const TICK = 10; // detik, kelipatan dari HEARTBEAT_EVERY dan SAVE_EVERY

  group("mengerjakan", () => {
    while (Date.now() < end) {
      sleep(TICK);
      sinceSave += TICK;
      sinceBeat += TICK;

      if (sinceBeat >= HEARTBEAT_EVERY) {
        sinceBeat = 0;
        const hb = sync({ type: "heartbeat", attemptId });
        check(hb, { "heartbeat 200": (r) => r.status === 200 }) || failedSteps.add(1);
      }

      if (sinceSave >= SAVE_EVERY) {
        sinceSave = 0;
        seq += 1;
        answers[`q${seq}`] = "A";
        const sv = sync({ type: "save", attemptId, answers, seq });
        check(sv, { "save 200": (r) => r.status === 200 }) || failedSteps.add(1);
      }
    }
  });

  group("kumpulkan", () => {
    const res = sync({ type: "submit", attemptId, answers });
    check(res, { "submit 200": (r) => r.status === 200 }) || failedSteps.add(1);
  });
}
