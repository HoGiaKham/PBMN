import { create } from 'zustand';
import { AuthenticatedUser } from '../types'; // đường dẫn tuỳ chỉnh theo dự án

interface AuthState {
	currentUser: AuthenticatedUser | null;
	setCurrentUser: (user: AuthenticatedUser | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
	currentUser: null,
	setCurrentUser: (user) => set({ currentUser: user }),
}));
