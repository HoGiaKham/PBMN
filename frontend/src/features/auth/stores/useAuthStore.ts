'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface AuthenticatedUser {
	id: string;
	username: string;
	fullName: string;
	roles: string[];
	permissions: string[];
}

interface AuthState {
	currentUser: AuthenticatedUser | null;
	token?: string | null;
	setCurrentUser: (user: AuthenticatedUser | null) => void;
	setToken: (token: string | null) => void;
	setPartial: (patch: Partial<AuthenticatedUser>) => void;
	reset: () => void;
}

// SSR-safe storage (không đụng window khi render server)
const storage = createJSONStorage(() => {
	if (typeof window === 'undefined') return undefined as any;
	return localStorage;
});

export const useAuthStore = create<AuthState>()(
	persist(
		(set, get) => ({
			currentUser: null,
			token: null,

			setCurrentUser: (user) => set({ currentUser: user }),
			setToken: (token) => set({ token }),

			setPartial: (patch) => {
				const curr = get().currentUser;
				if (!curr) return;
				set({ currentUser: { ...curr, ...patch } });
			},

			reset: () => set({ currentUser: null, token: null }),
		}),
		{
			name: 'auth-store', // key trong localStorage
			storage,
			// Chỉ persist những gì cần (tránh phình to storage)
			partialize: (state) => ({
				currentUser: state.currentUser,
				token: state.token,
			}),
			// Versioning để migrate khi đổi cấu trúc
			version: 1,
			// migrate: async (persisted, version) => persisted,
		}
	)
); 