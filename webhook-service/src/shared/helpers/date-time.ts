import { performance } from "node:perf_hooks";

const pad = (n: number) => n.toString().padStart(2, "0");

export function formatTimestampKeyForQueue(prefix = ""): string {
  const now = new Date();

  const yy = now.getFullYear().toString().slice(-2);
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const hh = pad(now.getHours());
  const mi = pad(now.getMinutes());
  const ss = pad(now.getSeconds());

  const timestamp = `${yy}${mm}${dd}${hh}${mi}${ss}`;
  const micro = Math.floor(performance.now() * 1000) % 1000000;

  return `${prefix}${timestamp}${micro}`;
}


