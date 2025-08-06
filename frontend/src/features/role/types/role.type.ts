import { Permission } from "@/features/permission/types";

export interface Role {
	id: number;
	name: string;
	description?: string;
	permissions?: Permission[];
}
