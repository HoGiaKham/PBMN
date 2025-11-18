import { MigrationInterface, QueryRunner } from "typeorm";

/* ---------------- MISSING PERMISSIONS DATA ---------------- */
const missingPermissionsSeed = [
	{ action: "main.report.ad-spend", description: "Báo cáo chi phí quảng cáo" },
	{ action: "main.user-group", description: "Quản lý nhóm người dùng" },
	{ action: "main.telesale", description: "Tác nghiệp Telesale" },
	{ action: "main.telesale-workflow", description: "Quy trình tác nghiệp" },
	{ action: "main.product-category", description: "Danh mục loại sản phẩm" },
	{ action: "main.product", description: "Danh mục sản phẩm" },
	{ action: "main.order", description: "Quản lý đơn hàng" },
	{ action: "main.customer", description: "Quản lý khách hàng" },
	{ action: "main.order-report", description: "Báo cáo đơn hàng" },
];

export class SeedMissingPermissions20251118085109_2025_11_18 implements MigrationInterface {
	name = "SeedMissingPermissions20251118085109_2025_11_18";

	public async up(queryRunner: QueryRunner): Promise<void> {
		console.log("⚡ Seed missing permissions start...");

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
		const allActions = missingPermissionsSeed.map((p) => p.action);
		const existingPermissions = await queryRunner.query(
			`SELECT id, action FROM permission WHERE action = ANY($1)`,
			[allActions],
		);

		// Tạo map để check nhanh
		const existingActionsMap = new Map(
			existingPermissions.map((p: { id: string; action: string }) => [p.action, p.id]),
		);

		// Chỉ insert những permission chưa tồn tại
		const permissionsToInsert = missingPermissionsSeed.filter(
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
				console.log(`✅ Inserted permission: ${p.action}`);
			}
		}

		// Log những permission đã tồn tại
		const skippedActions = missingPermissionsSeed.filter((p) => existingActionsMap.has(p.action));
		if (skippedActions.length > 0) {
			console.log(
				`⚠️  Skipped ${skippedActions.length} permissions (already exist): ${skippedActions.map((p) => p.action).join(", ")}`,
			);
		}

		// Thêm các permission mới vào role Admin nếu role tồn tại
		const adminRole = await queryRunner.query(
			`SELECT id FROM role WHERE name = $1`,
			["Admin"],
		);

		if (adminRole.length > 0) {
			const roleId = adminRole[0].id;

			// Lấy lại tất cả permission ids (bao gồm cả những cái vừa insert)
			const allPermissions = await queryRunner.query(
				`SELECT id, action FROM permission WHERE action = ANY($1)`,
				[allActions],
			);

			// Check những permission đã có trong role_permissions chưa
			if (allPermissions.length > 0) {
				const permissionIds = allPermissions.map((p: { id: string }) => p.id);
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

				// Chỉ thêm những permission chưa có trong role
				let addedCount = 0;
				for (const p of missingPermissionsSeed) {
					const permissionId = actionToPermissionIdMap.get(p.action);
					if (permissionId && !existingPermissionIdsSet.has(permissionId)) {
						await queryRunner.query(
							`INSERT INTO role_permissions (role_id, permission_id)
							VALUES ($1, $2)
							ON CONFLICT (role_id, permission_id) DO NOTHING`,
							[roleId, permissionId],
						);
						console.log(`✅ Added permission ${p.action} to Admin role`);
						addedCount++;
					}
				}

				if (addedCount === 0 && missingPermissionsSeed.length > 0) {
					console.log(
						`ℹ️  All ${missingPermissionsSeed.length} permissions already exist in Admin role`,
					);
				}
			}
		}

		console.log("🎉 SEED MISSING PERMISSIONS COMPLETE!");
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		console.log("⚡ Rollback missing permissions...");

		// Xóa các permission khỏi role Admin trước
		const adminRole = await queryRunner.query(
			`SELECT id FROM role WHERE name = $1`,
			["Admin"],
		);

		if (adminRole.length > 0) {
			const roleId = adminRole[0].id;

			for (const p of missingPermissionsSeed) {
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

		// Xóa các permission
		for (const p of missingPermissionsSeed) {
			await queryRunner.query(
				`DELETE FROM permission WHERE action = $1`,
				[p.action],
			);
		}

		console.log("🎉 ROLLBACK MISSING PERMISSIONS COMPLETE!");
	}
}

