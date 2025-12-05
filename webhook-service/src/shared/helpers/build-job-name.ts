import { createHash } from "crypto";

/**
 * Tạo job name từ payload bằng cách MD5 JSON string
 * @param payload Payload object để tạo job name
 * @param prefix Optional prefix cho job name (ví dụ: "webhook", "task")
 * @returns Job name dạng "prefix:hash" hoặc chỉ "hash" nếu không có prefix
 * 
 * @example
 * buildJobName({ userId: "123", action: "sync" }) // "a1b2c3d4e5f6..."
 * buildJobName({ userId: "123", action: "sync" }, "webhook") // "webhook:a1b2c3d4e5f6..."
 */
export function buildJobName(payload: any, prefix?: string): string {
  // Chuyển payload thành JSON string
  const json = JSON.stringify(payload);
  
  // MD5 hash
  const hash = createHash("md5").update(json).digest("hex");
  
  // Trả về với prefix nếu có, không thì chỉ trả về hash
  return prefix ? `${prefix}:${hash}` : hash;
}

