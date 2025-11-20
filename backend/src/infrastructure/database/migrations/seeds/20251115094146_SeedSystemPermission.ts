import { MigrationInterface, QueryRunner } from "typeorm";

/* ---------------- NEW PERMISSIONS DATA ---------------- */
const newPermissionsSeed = [
	{ action: "main.system", description: "Quản lý hệ thống" },
	{ action: "main.marketing", description: "Quản lý marketing" },
];

export class SeedSystemPermission20251115094146 implements MigrationInterface {
	name = "SeedSystemPermission20251115094146";

	public async up(queryRunner: QueryRunner): Promise<void> {
		// Kiểm tra xem bảng permission đã tồn tại chưa
		const tableExists = await queryRunner.query(`
			SELECT EXISTS (
				SELECT FROM information_schema.tables 
				WHERE table_schema = 'public' 
				AND table_name = 'permission'
			);
		`);

		if (!tableExists[0].exists) {
			throw new Error("Table 'permission' does not exist. Please run schema migrations first.");
		}

		// Check tất cả actions trước để xem cái nào đã tồn tại
		const allActions = newPermissionsSeed.map((p) => p.action);
		const existingPermissions = await queryRunner.query(
			`SELECT id, action FROM permission WHERE action = ANY($1)`,
			[allActions],
		);

		// Tạo map để check nhanh
		const existingActionsMap = new Map(
			existingPermissions.map((p: { id: string; action: string }) => [p.action, p.id]),
		);

		// Chỉ insert những permission chưa tồn tại
		const permissionsToInsert = newPermissionsSeed.filter(
			(p) => !existingActionsMap.has(p.action),
		);

		if (permissionsToInsert.length > 0) {
			// Insert tất cả permissions chưa tồn tại cùng lúc
			for (const p of permissionsToInsert) {
				await queryRunner.query(
					`INSERT INTO permission (action, description)
					VALUES ($1, $2)
					ON CONFLICT (action) DO NOTHING`,
					[p.action, p.description],
				);
			}
		}

		// Thêm các permission mới vào role Admin nếu role tồn tại
		const adminRole = await queryRunner.query(
			`SELECT id FROM role WHERE name = $1`,
			["Admin"],
		);

		if (adminRole.length > 0) {
			const roleId = adminRole[0].id;

			// Lấy lại tất cả permission ids (bao gồm cả những cái vừa insert và đã tồn tại)
			const allPermissions = await queryRunner.query(
				`SELECT id, action FROM permission WHERE action = ANY($1)`,
				[allActions],
			);

			if (allPermissions.length > 0) {
				const permissionIds = allPermissions.map((p: { id: string }) => p.id);

				// Check những permission đã có trong role_permissions chưa
				const existingRolePermissions = await queryRunner.query(
					`SELECT permission_id FROM role_permissions 
					WHERE role_id = $1 AND permission_id = ANY($2)`,
					[roleId, permissionIds],
				);

				const existingPermissionIdsSet = new Set(
					existingRolePermissions.map((rp: { permission_id: string }) => rp.permission_id),
				);

				// Tạo map action -> permission_id
				const actionToPermissionIdMap = new Map(
					allPermissions.map((p: { id: string; action: string }) => [p.action, p.id]),
				);

				// Thêm tất cả permission mới vào Admin role
				for (const p of newPermissionsSeed) {
					const permissionId = actionToPermissionIdMap.get(p.action);
					if (permissionId && !existingPermissionIdsSet.has(permissionId)) {
						await queryRunner.query(
							`INSERT INTO role_permissions (role_id, permission_id)
							VALUES ($1, $2)
							ON CONFLICT (role_id, permission_id) DO NOTHING`,
							[roleId, permissionId],
						);
					}
				}
			}
		}
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		// Xóa các permission mới khỏi role Admin trước
		const adminRole = await queryRunner.query(
			`SELECT id FROM role WHERE name = $1`,
			["Admin"],
		);

		if (adminRole.length > 0) {
			const roleId = adminRole[0].id;

			for (const p of newPermissionsSeed) {
				const permission = await queryRunner.query(
					`SELECT id FROM permission WHERE action = $1`,
					[p.action],
				);

				if (permission.length > 0) {
					const permissionId = permission[0].id;

					await queryRunner.query(
						`DELETE FROM role_permissions WHERE role_id = $1 AND permission_id = $2`,
						[roleId, permissionId],
					);
				}
			}
		}

		// Xóa các permission mới
		for (const p of newPermissionsSeed) {
			await queryRunner.query(`DELETE FROM permission WHERE action = $1`, [p.action]);
		}
	}
}

