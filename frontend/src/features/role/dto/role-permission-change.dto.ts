export interface RolePermissionChange {
	roleId: number;
	permissionId: number;
	type: 'add' | 'remove';
}
