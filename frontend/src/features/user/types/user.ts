import { Role } from "@/features/role/types";

export interface User {
	id: number;
	username: string;
	fullName: string;
	password: string;
	isActive: boolean;
	createdAt: Date;
	updatedAt: Date;
	deletedAt: Date | null;
	roles: Role[];

	// [key: string]: any;
}