import { Accountrovider } from "./account-provider";

export interface Account {
	id: number;
	userId: number;
	provider: Accountrovider;
	providerAccountId: string;
	providerAccountName?: string;
	providerAccountEmail?: string;
	providerAccountAvatarUrl?: string;
	accessToken?: string | null;
	refreshToken?: string | null;
	expiresAt?: number | null;
	createdAt: string;
	updatedAt: string;
}
