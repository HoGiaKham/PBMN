export interface User {
	id: number;
	username: string;
	fullName: string;
	password: string;
	isActive: boolean;
	createdAt: string;
	updatedAt: string;
	deletedAt: string | null;
	[key: string]: any;
}