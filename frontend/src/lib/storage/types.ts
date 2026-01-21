// lib/storage/types.ts
export interface StorageDriver {
  get<T = unknown>(key: string): T | null
  set<T = unknown>(key: string, value: T): void
  remove(key: string): void
}


// lib/storage/tagged-types.ts
export type TaggedDate = {
  __type: "Date"
  value: string
}
