import { create } from 'zustand'

type UserProfile = {
	username: string
	fullName: string
	email?: string
}

type UserStore = {
	user: UserProfile | null
	setUser: (user: UserProfile) => void
	clearUser: () => void
}

export const useUserStore = create<UserStore>((set) => ({
	user: null,
	setUser: (user) => set({ user }),
	clearUser: () => set({ user: null }),
}))
