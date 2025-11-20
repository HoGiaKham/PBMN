import { MigrationInterface, QueryRunner } from "typeorm";

/* ---------------- PERMISSIONS TO DELETE (CASCADE) ---------------- */
const permissionsToDelete = [
	// Các permission cũ cần xóa (đang có trong DB với prefix main.user.* và main.role.*)
	"main.user.create",
	"main.user.read",
	"main.user.update",
	"main.user.delete",
	"main.role.create",
	"main.role.read",
	"main.role.update",
	"main.role.delete",
	// Các permission cũ của page-welcome-message và template-campaign (chưa có prefix main.marketing.*)
	"main.page-welcome-message.create",
	"main.page-welcome-message.read",
	"main.page-welcome-message.update",
	"main.page-welcome-message.delete",
	"main.template-campaign.create",
	"main.template-campaign.read",
	"main.template-campaign.update",
	"main.template-campaign.delete",
	// Các permission cũ của ad-channels và ads-metric (chưa có prefix main.marketing.*)
	"main.ad-channels.create",
	"main.ad-channels.read",
	"main.ad-channels.update",
	"main.ad-channels.delete",
	"main.ads-metric.create",
	"main.ads-metric.read",
	"main.ads-metric.update",
	"main.ads-metric.delete",
	// Các permission cũ của admin logs (chưa có prefix admin.log.*)
	"admin.ad-action-logs.read",
	"admin.ads-creator-batch.read",
	"admin.workflow-logs.read",
];

/* ---------------- NEW PERMISSIONS DATA ---------------- */
const newPermissionsSeed = [
	// Page Welcome Message CRUD
	{ action: "main.marketing.page-welcome-message.create", description: "Tạo tin nhắn mẫu" },
	{ action: "main.marketing.page-welcome-message.read", description: "Xem tin nhắn mẫu" },
	{ action: "main.marketing.page-welcome-message.update", description: "Cập nhật tin nhắn mẫu" },
	{ action: "main.marketing.page-welcome-message.delete", description: "Xóa tin nhắn mẫu" },
	// Template Campaign CRUD
	{ action: "main.marketing.template-campaign.create", description: "Tạo mẫu chiến dịch" },
	{ action: "main.marketing.template-campaign.read", description: "Xem mẫu chiến dịch" },
	{ action: "main.marketing.template-campaign.update", description: "Cập nhật mẫu chiến dịch" },
	{ action: "main.marketing.template-campaign.delete", description: "Xóa mẫu chiến dịch" },
	// User CRUD (với prefix main.system.* để khớp với parent main.system.user)
	{ action: "main.system.user.create", description: "Thêm mới người dùng" },
	{ action: "main.system.user.read", description: "Xem danh sách người dùng" },
	{ action: "main.system.user.update", description: "Cập nhật thông tin người dùng" },
	{ action: "main.system.user.delete", description: "Xóa người dùng" },
	// Role CRUD (với prefix main.system.* để khớp với parent main.system.role)
	{ action: "main.system.role.create", description: "Thêm mới vai trò" },
	{ action: "main.system.role.read", description: "Xem danh sách vai trò" },
	{ action: "main.system.role.update", description: "Cập nhật thông tin vai trò" },
	{ action: "main.system.role.delete", description: "Xóa vai trò" },
	// Ad Channels CRUD (với prefix main.marketing.* để khớp với parent main.marketing.ad-channels)
	{ action: "main.marketing.ad-channels.create", description: "Tạo chiến dịch" },
	{ action: "main.marketing.ad-channels.read", description: "Xem chiến dịch" },
	{ action: "main.marketing.ad-channels.update", description: "Cập nhật chiến dịch" },
	{ action: "main.marketing.ad-channels.delete", description: "Xóa chiến dịch" },
	// Ads Metric CRUD (với prefix main.marketing.* để khớp với parent main.marketing.ads-metric)
	{ action: "main.marketing.ads-metric.create", description: "Tạo thông số quảng cáo" },
	{ action: "main.marketing.ads-metric.read", description: "Xem thông số quảng cáo" },
	{ action: "main.marketing.ads-metric.update", description: "Cập nhật thông số quảng cáo" },
	{ action: "main.marketing.ads-metric.delete", description: "Xóa thông số quảng cáo" },
	// Admin Logs Read (với prefix admin.log.* để khớp với parent)
	{ action: "admin.log.ad-action.read", description: "Xem lịch sử thao tác quảng cáo" },
	{ action: "admin.log.ads-creator-batch.read", description: "Xem lịch sử tạo quảng cáo" },
	{ action: "admin.log.workflow.read", description: "Xem lịch sử xử lý" },
];

export class SeedMissingPermissions20251115094145 implements MigrationInterface {
	name = "SeedMissingPermissions20251115094145";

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

		// Xóa các permission cũ (cascade) nếu tồn tại
		for (const action of permissionsToDelete) {
			const permission = await queryRunner.query(
				`SELECT id FROM permission WHERE action = $1`,
				[action],
			);

			if (permission.length > 0) {
				const permissionId = permission[0].id;

				// Xóa khỏi tất cả role_permissions (tất cả roles)
				await queryRunner.query(
					`DELETE FROM role_permissions WHERE permission_id = $1 RETURNING role_id`,
					[permissionId],
				);

				// Xóa permission (sẽ cascade nếu có foreign key constraints)
				await queryRunner.query(`DELETE FROM permission WHERE id = $1`, [permissionId]);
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

