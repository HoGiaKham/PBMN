import { BaseJsonStorage } from "./base-json"

export class LocalStorageDriver extends BaseJsonStorage {
	protected getRaw(key: string): string | null {
		return localStorage.getItem(key)
	}

	protected setRaw(key: string, value: string): void {
		localStorage.setItem(key, value)
	}

	protected removeRaw(key: string): void {
		localStorage.removeItem(key)
	}
}
