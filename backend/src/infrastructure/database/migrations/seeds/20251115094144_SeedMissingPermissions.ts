import { MigrationInterface, QueryRunner } from "typeorm";

/* ---------------- PERMISSIONS TO DELETE (CASCADE) ---------------- */
const permissionsToDelete = [
	"main.telesale",
	"main.telesale-workflow",
	"main.telesale-worktime",
	"main.order-report",
	"main.order.report",
	"main.customer",
	"main.product-category",
	"main.ad-channels",
	"main.ads-creator",
	"main.ads-metric",
	"main.page-welcome-message",
	"main.template-campaign",
	"main.role",
	"main.user",
	"main.user-group",
	"admin.ad-action-logs",
	"admin.ads-creator-batch",
	"admin.workflow-logs",
	"main.channels",
	"main.chat",
	"main.multi-chat",
];

/* ---------------- NEW PERMISSIONS DATA ---------------- */
const newPermissionsSeed = [
	{ action: "main.telesale", description: "Quản lý Telesale" },
	{ action: "main.telesale.workflow", description: "Quy trình tác nghiệp" },
	{ action: "main.telesale.task", description: "Tác nghiệp Telesale" },
	{ action: "main.telesale.user", description: "Nhân viên Telesale" },
	{ action: "main.report", description: "Danh mục báo cáo" },
	{ action: "main.order.list", description: "Quản lý đơn hàng" },
	{ action: "main.customer.list", description: "Quản lý khách hàng" },
	{ action: "main.order.report", description: "Báo cáo đơn hàng" },
	{ action: "main.product.category", description: "Danh mục loại sản phẩm" },
	{ action: "main.product.list", description: "Danh mục sản phẩm" },
	{ action: "main.marketing.ad-channels", description: "Quản lý chiến dịch" },
	{ action: "main.marketing.ads-creator", description: "Tạo quảng cáo" },
	{ action: "main.marketing.ads-metric", description: "Thông số quảng cáo" },
	{ action: "main.marketing.page-welcome-message", description: "Cài đặt tin nhắn mẫu" },
	{ action: "main.marketing.template-campaign", description: "Cài đặt mẫu chiến dịch" },
	{ action: "main.system.role", description: "Quản lý vai trò & quyền" },
	{ action: "main.system.user", description: "Quản lý người dùng" },
	{ action: "main.system.user-group", description: "Quản lý nhóm người dùng" },
	{ action: "admin.log", description: "Quản lý lịch sử" },
	{ action: "admin.log.ad-action", description: "Lịch sử thao tác quảng cáo" },
	{ action: "admin.log.ads-creator-batch", description: "Lịch sử tạo quảng cáo" },
	{ action: "admin.log.workflow", description: "Lịch sử xử lý" },
	{ action: "main.messaging", description: "Quản lý kênh chat" },
	{ action: "main.messaging.channels", description: "Quản lý kênh chat" },
	{ action: "main.messaging.chat", description: "Tin nhắn trực tuyến" },
	{ action: "main.messaging.multi-chat", description: "Nhóm chat đa kênh" },
];

export class SeedMissingPermissions20251115094144 implements MigrationInterface {
	name = "SeedMissingPermissions20251115094144";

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

		// Xóa các permission cũ (cascade) nếu tồn tại
		console.log("🗑️  Deleting old permissions (cascade)...");
		for (const action of permissionsToDelete) {
			const permission = await queryRunner.query(
				`SELECT id FROM permission WHERE action = $1`,
				[action],
			);

			if (permission.length > 0) {
				const permissionId = permission[0].id;

				// Xóa khỏi tất cả role_permissions (tất cả roles)
				const deletedRolePermissions = await queryRunner.query(
					`DELETE FROM role_permissions WHERE permission_id = $1 RETURNING role_id`,
					[permissionId],
				);
				if (deletedRolePermissions.length > 0) {
					console.log(
						`  → Removed from ${deletedRolePermissions.length} role(s): ${action}`,
					);
				}

				// Xóa permission (sẽ cascade nếu có foreign key constraints)
				await queryRunner.query(`DELETE FROM permission WHERE id = $1`, [permissionId]);
				console.log(`✅ Deleted permission (cascade): ${action}`);
			} else {
				console.log(`ℹ️  Permission not found (skip): ${action}`);
			}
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
				console.log(`✅ Inserted permission: ${p.action}`);
			}
		}

		// Log những permission đã tồn tại
		const skippedActions = newPermissionsSeed.filter((p) => existingActionsMap.has(p.action));
		if (skippedActions.length > 0) {
			console.log(
				`⚠️  Skipped ${skippedActions.length} permissions (already exist): ${skippedActions.map((p) => p.action).join(", ")}`,
			);
		}

		// Thêm các permission mới vào role Admin nếu role tồn tại
		console.log("➕ Adding new permissions to Admin role...");
		const adminRole = await queryRunner.query(
			`SELECT id FROM role WHERE name = $1`,
			["Admin"],
		);

		if (adminRole.length === 0) {
			console.log("⚠️  Admin role not found. Skipping role assignment.");
		} else {
			const roleId = adminRole[0].id;
			console.log(`✓ Found Admin role (id: ${roleId})`);

			// Lấy lại tất cả permission ids (bao gồm cả những cái vừa insert và đã tồn tại)
			const allPermissions = await queryRunner.query(
				`SELECT id, action FROM permission WHERE action = ANY($1)`,
				[allActions],
			);

			if (allPermissions.length === 0) {
				console.log("⚠️  No permissions found to add to Admin role.");
			} else {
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
				let addedCount = 0;
				let skippedCount = 0;
				for (const p of newPermissionsSeed) {
					const permissionId = actionToPermissionIdMap.get(p.action);
					if (permissionId) {
						if (!existingPermissionIdsSet.has(permissionId)) {
							await queryRunner.query(
								`INSERT INTO role_permissions (role_id, permission_id)
								VALUES ($1, $2)
								ON CONFLICT (role_id, permission_id) DO NOTHING`,
								[roleId, permissionId],
							);
							console.log(`  ✅ Added permission ${p.action} (id: ${permissionId}) to Admin role`);
							addedCount++;
						} else {
							console.log(`  ⏭️  Skipped ${p.action} (already in Admin role)`);
							skippedCount++;
						}
					} else {
						console.log(`  ⚠️  Permission ${p.action} not found in database`);
					}
				}

				console.log(
					`📊 Summary: Added ${addedCount}, Skipped ${skippedCount}, Total ${newPermissionsSeed.length}`,
				);
			}
		}

		console.log("🎉 SEED MISSING PERMISSIONS COMPLETE!");
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		console.log("⚡ Rollback missing permissions...");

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

		// Khôi phục các permission cũ (nếu cần)
		// Note: Không tự động khôi phục vì có thể đã bị xóa từ trước

		console.log("🎉 ROLLBACK MISSING PERMISSIONS COMPLETE!");
	}
}

