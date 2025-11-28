import { createHash } from "crypto";

type Jsonish = any;

const SECRET_KEYS = new Set([
  "access_token",
  "token",
  "authorization",
  "auth",
  "api_key",
  "x-api-key",
  "x-access-token",
]);

const md5 = (s: string) => createHash("md5").update(s).digest("hex");

const isPlain = (v: any): v is Record<string, any> =>
  v &&
  typeof v === "object" &&
  !Array.isArray(v) &&
  Object.prototype.toString.call(v) === "[object Object]";

function deepMerge<T extends Jsonish>(...parts: T[]): T {
  const out: any = {};
  for (const p of parts) assign(out, p);
  return out as T;

  function assign(target: any, src: any) {
    if (src == null) return target;
    if (isPlain(src)) {
      for (const k of Object.keys(src)) {
        const v = src[k];
        if (v === undefined) continue;
        if (isPlain(v)) {
          target[k] = assign(isPlain(target[k]) ? target[k] : {}, v);
        } else {
          target[k] = v;
        }
      }
      return target;
    }
    (target._extras ??= []).push(src);
    return target;
  }
}

function normalize(v: any): any {
  if (v === undefined) return undefined;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "bigint") return v.toString();
  if (Array.isArray(v)) return v.map(normalize);
  if (isPlain(v)) {
    const out: any = {};
    for (const k of Object.keys(v)) {
      const nv = normalize(v[k]);
      if (nv !== undefined) out[k] = nv;
    }
    return out;
  }
  return v;
}

function redactAndSort(v: any): any {
  if (Array.isArray(v)) return v.map(redactAndSort);
  if (isPlain(v)) {
    const out: any = {};
    for (const k of Object.keys(v).sort()) {
      let val = v[k];
      if (
        SECRET_KEYS.has(k) &&
        (typeof val === "string" || typeof val === "number")
      ) {
        val = md5(String(val));
      }
      out[k] = redactAndSort(val);
    }
    return out;
  }
  return v;
}

function stableStringify(v: any): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(",")}]`;
  const keys = Object.keys(v).sort();
  return `{${keys
    .map((k) => JSON.stringify(k) + ":" + stableStringify(v[k]))
    .join(",")}}`;
}

export function buildCacheKey(prefix: string, ...parts: any[]): string {
  const merged = deepMerge(...parts);
  const normalized = normalize(merged);
  const canonical = redactAndSort(normalized);
  const json = stableStringify(canonical);
  const fp = md5(json);
  return `${prefix}:${fp}`;
}


