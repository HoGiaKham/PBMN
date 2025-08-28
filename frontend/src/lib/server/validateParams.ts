export function validateParams(params: unknown): boolean {
  return typeof (params as any).fields === "string"
    ? (params as any).fields.trim().length > 0
    : Array.isArray((params as any).fields)
      ? (params as any).fields.length > 0
      : false
}
