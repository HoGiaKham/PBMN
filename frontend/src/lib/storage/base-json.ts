// lib/storage/base-json.ts
import { encode } from "./encode"
import { decode } from "./decode"
import type { StorageDriver } from "./types"

export abstract class BaseJsonStorage implements StorageDriver {
	protected abstract getRaw(key: string): string | null
	protected abstract setRaw(key: string, value: string): void
	protected abstract removeRaw(key: string): void

	get<T>(key: string): T | null {
		if (typeof window === "undefined") return null

		try {
			const raw = this.getRaw(key)
			if (!raw) return null
			return decode(JSON.parse(raw)) as T
		} catch (error) {
			console.error("[Storage] get failed:", key, error)
			return null
		}
	}

	set<T>(key: string, value: T): void {
		if (typeof window === "undefined") return

		try {
			const encoded = encode(value)
			this.setRaw(key, JSON.stringify(encoded))
		} catch (error) {
			console.error("[Storage] set failed:", key, error)
		}
	}

	remove(key: string): void {
		if (typeof window === "undefined") return

		try {
			this.removeRaw(key)
		} catch (error) {
			console.error("[Storage] remove failed:", key, error)
		}
	}
}
