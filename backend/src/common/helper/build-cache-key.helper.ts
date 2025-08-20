import { createHash } from 'crypto';

type Jsonish = any;

const SECRET_KEYS = new Set([
  'access_token',
  'token',
  'authorization',
  'auth',
  'api_key',
  'x-api-key',
  'x-access-token',
]);

/* ===== helpers gọn gàng ===== */
const md5 = (s: string) => createHash('md5').update(s).digest('hex');

const isPlain = (v: any): v is Record<string, any> =>
  v &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.prototype.toString.call(v) === '[object Object]';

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
          target[k] = v; // array/primitive replace
        }
      }
      return target;
    }
    // nếu không phải object thuần, gắn vào mảng _extras để vẫn tính vào fingerprint
    (target._extras ??= []).push(src);
    return target;
  }
}

function normalize(v: any): any {
  if (v === undefined) return undefined;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'bigint') return v.toString();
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

// redacting + sort keys ổn định
function redactAndSort(v: any): any {
  if (Array.isArray(v)) return v.map(redactAndSort);
  if (isPlain(v)) {
    const out: any = {};
    for (const k of Object.keys(v).sort()) {
      let val = v[k];
      // nếu là secret key và là primitive -> hash để ẩn
      if (
        SECRET_KEYS.has(k) &&
        (typeof val === 'string' || typeof val === 'number')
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
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  const keys = Object.keys(v).sort();
  return `{${keys.map((k) => JSON.stringify(k) + ':' + stableStringify(v[k])).join(',')}}`;
}

/* ======= ONE-FUNC API ======= */
/**
 * Dùng 1 hàm duy nhất.
 * Ví dụ:
 *   const cacheKey = buildCacheKey({
 *     url, params, token, userId, internalAccountId: dto.internalAccountId, accountId: dto.accountId
 *   });
 */
export function buildCacheKey(prefix: string, ...parts: any[]): string {
  // 1) gộp các phần
  const merged = deepMerge(...parts);
  // 2) chuẩn hoá & bỏ undefined
  const normalized = normalize(merged);
  // 3) ẩn secret fields + sort keys
  const canonical = redactAndSort(normalized);
  // 4) stringify ổn định
  const json = stableStringify(canonical);
  // 5) hash nhanh (md5). Muốn mạnh hơn có thể đổi sha256.
  const fp = md5(json);
  // 6) prefix cố định cho ngắn gọn
  return `${prefix}:${fp}`;
}
