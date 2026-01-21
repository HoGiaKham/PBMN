import { BaseJsonStorage } from "./base-json"

export class SessionStorageDriver extends BaseJsonStorage {
	protected getRaw(key: string): string | null {
		return sessionStorage.getItem(key)
	}

	protected setRaw(key: string, value: string): void {
		sessionStorage.setItem(key, value)
	}

	protected removeRaw(key: string): void {
		sessionStorage.removeItem(key)
	}
}
