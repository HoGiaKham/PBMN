import { MigrationInterface, QueryRunner } from "typeorm";

/* ---------------- PERMISSIONS DATA ---------------- */
const permissionsSeed = [
	{ action: "main.user", description: "Quản lý người dùng" },
	{ action: "main.user.create", description: "Thêm mới người dùng" },
	{ action: "main.user.read", description: "Xem danh sách người dùng" },
	{ action: "main.user.update", description: "Cập nhật thông tin người dùng" },
	{ action: "main.user.delete", description: "Xóa người dùng" },

	{ action: "main.role", description: "Quản lý vai trò & quyền" },
	{ action: "main.role.create", description: "Thêm mới vai trò" },
	{ action: "main.role.read", description: "Xem danh sách vai trò" },
	{ action: "main.role.update", description: "Cập nhật thông tin vai trò" },
	{ action: "main.role.delete", description: "Xóa vai trò" },

	{ action: "main.account", description: "Quản lý tài khoản" },
	{ action: "main.account.create", description: "Thêm mới tài khoản" },
	{ action: "main.account.read", description: "Xem danh sách tài khoản" },
	{ action: "main.account.update", description: "Cập nhật thông tin tài khoản" },
	{ action: "main.account.delete", description: "Xóa tài khoản" },

	{ action: "main.ad-channels", description: "Quản lý chiến dịch" },
	{ action: "main.ad-channels.create", description: "Thêm mới kênh" },
	{ action: "main.ad-channels.read", description: "Xem danh sách kênh" },
	{ action: "main.ad-channels.update", description: "Cập nhật thông tin kênh" },
	{ action: "main.ad-channels.delete", description: "Xóa kênh" },

	{ action: "admin.system", description: "Cấu hình hệ thống" },
	{ action: "admin.system.config", description: "Cấu hình hệ thống" },

	{ action: "main.dashboard", description: "Trang chủ" },
	{ action: "main.notification", description: "Trung tâm thông báo" },
	{ action: "main.automation", description: "Cài đặt tự động hóa" },
	{ action: "main.ads-metric", description: "Thông số quảng cáo" },
	{ action: "main.page-welcome-message", description: "Cài đặt tin nhắn mẫu" },
	{ action: "main.template-campaign", description: "Cài đặt mẫu chiến dịch" },
	{ action: "main.media", description: "Quản lý file phương tiện" },
	{ action: "main.ads-creator", description: "Tạo quảng cáo" },
	{ action: "main.channels", description: "Quản lý kênh chat" },
	{ action: "main.chat", description: "Tin nhắn trực tuyến" },
	{ action: "main.multi-chat", description: "Nhóm chat đa kênh" },

	{ action: "admin.ad-action-logs", description: "Lịch sử thao tác quảng cáo" },
	{ action: "admin.ads-creator-batch", description: "Lịch sử tạo quảng cáo" },
	{ action: "admin.workflow-logs", description: "Lịch sử xử lý" },

	{ action: "main.automation.create", description: "Thêm mới cấu hình tự động hóa" },
	{ action: "main.automation.read", description: "Xem danh sách cấu hình tự động hóa" },
	{ action: "main.automation.update", description: "Cập nhật cấu hình tự động hóa" },
	{ action: "main.automation.delete", description: "Xóa cấu hình tự động hóa" },

	{ action: "main.ads-metric.create", description: "Thêm mới thông số quảng cáo" },
	{ action: "main.ads-metric.read", description: "Xem danh sách thông số quảng cáo" },
	{ action: "main.ads-metric.update", description: "Cập nhật thông số quảng cáo" },
	{ action: "main.ads-metric.delete", description: "Xóa thông số quảng cáo" },

	{ action: "main.page-welcome-message.create", description: "Thêm mới tin nhắn chào mừng" },
	{ action: "main.page-welcome-message.read", description: "Xem danh sách tin nhắn chào mừng" },
	{ action: "main.page-welcome-message.update", description: "Cập nhật tin nhắn chào mừng" },
	{ action: "main.page-welcome-message.delete", description: "Xóa tin nhắn chào mừng" },

	{ action: "main.template-campaign.create", description: "Thêm mới mẫu chiến dịch" },
	{ action: "main.template-campaign.read", description: "Xem danh sách mẫu chiến dịch" },
	{ action: "main.template-campaign.update", description: "Cập nhật mẫu chiến dịch" },
	{ action: "main.template-campaign.delete", description: "Xóa mẫu chiến dịch" },

	{ action: "main.media.create", description: "Thêm mới phương tiện" },
	{ action: "main.media.read", description: "Xem thư viện phương tiện" },
	{ action: "main.media.update", description: "Cập nhật thông tin phương tiện" },
	{ action: "main.media.delete", description: "Xóa phương tiện" },

	{ action: "main.dashboard.facebook", description: "Xem thống kê trang Facebook" },
	{ action: "main.dashboard.ads-manager", description: "Xem thống kê Ads Manager" },

	{ action: "main.notification.read", description: "Xem danh sách thông báo" },
	{ action: "admin.ad-action-logs.read", description: "Xem danh sách lịch sử thao tác quảng cáo" },
	{ action: "admin.ads-creator-batch.read", description: "Xem danh sách lịch sử tạo quảng cáo" },
	{ action: "admin.workflow-logs.read", description: "Xem danh sách lịch sử xử lý hệ thống" },
];

export class SeedBaseData20251115094143_2025_11_15 implements MigrationInterface {
	name = "SeedBaseData20251115094143_2025_11_15";

	public async up(queryRunner: QueryRunner): Promise<void> {
		console.log("⚡ Seed start...");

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

		/* 1. Insert permissions (DB tự sinh id) */
		const permissionIds: string[] = [];

		for (const p of permissionsSeed) {
			const result = await queryRunner.query(
				`INSERT INTO permission (action, description)
         VALUES ($1, $2)
         RETURNING id`,
				[p.action, p.description],
			);

			permissionIds.push(result[0].id);
		}

		/* 2. Insert role (DB tự sinh id) */
		const roleResult = await queryRunner.query(
			`INSERT INTO role (name, description)
       VALUES ($1, $2)
       RETURNING id`,
			["Admin", null],
		);
		const roleId = roleResult[0].id;

		/* 3. Insert admin user (DB tự sinh id) */
		const adminResult = await queryRunner.query(
			`INSERT INTO public."user"
        (username, password, full_name, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, true, NOW(), NOW())
       RETURNING id`,
			[
				"admin",
				'$2b$10$MoL7SISZ1DucsATK6k.PxuCHRc2KuoD05fYvbS3egy72zviwcR4T6',
				"Admin",
			],
		);
		const adminId = adminResult[0].id;

		/* 4. Insert role_permissions (không có id → cứ insert) */
		for (const pid of permissionIds) {
			await queryRunner.query(
				`INSERT INTO role_permissions (role_id, permission_id)
         VALUES ($1, $2)`,
				[roleId, pid],
			);
		}

		/* 5. Insert user_roles */
		await queryRunner.query(
			`INSERT INTO user_roles (user_id, role_id)
       VALUES ($1, $2)`,
			[adminId, roleId],
		);

		console.log("🎉 SEED COMPLETE!");
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		console.log("⚡ Rollback seed data...");

		/* 5. Delete user_roles */
		await queryRunner.query(
			`DELETE FROM user_roles WHERE user_id IN (
        SELECT id FROM public."user" WHERE username = $1
       )`,
			["admin"],
		);

		/* 4. Delete role_permissions */
		await queryRunner.query(
			`DELETE FROM role_permissions WHERE role_id IN (
        SELECT id FROM role WHERE name = $1
       )`,
			["Admin"],
		);

		/* 3. Delete admin user */
		await queryRunner.query(
			`DELETE FROM public."user" WHERE username = $1`,
			["admin"],
		);

		/* 2. Delete role */
		await queryRunner.query(
			`DELETE FROM role WHERE name = $1`,
			["Admin"],
		);

		/* 1. Delete permissions */
		for (const p of permissionsSeed) {
			await queryRunner.query(
				`DELETE FROM permission WHERE action = $1`,
				[p.action],
			);
		}

		console.log("🎉 ROLLBACK COMPLETE!");
	}
}

