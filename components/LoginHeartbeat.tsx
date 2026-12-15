"use client";

import { useEffect } from "react";
import { recordHeartbeat } from "@/lib/login-log-client";

// Heartbeat Log Login (dari components/session-heartbeat.tsx repo SMKI/MID): setiap 20 detik dan saat tab
// kembali fokus. Log Login SMKI menganggap sesi selesai bila heartbeat berhenti lebih dari 1 menit.
const HEARTBEAT_INTERVAL_MS = 20_000;

export default function LoginHeartbeat() {
  useEffect(() => {
    void recordHeartbeat(true);
    const interval = window.setInterval(() => { void recordHeartbeat(false); }, HEARTBEAT_INTERVAL_MS);
    const onFocus = () => { void recordHeartbeat(true); };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
  return null;
}
