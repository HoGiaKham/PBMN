import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIsSchedulerAndNullableUserIdToTelesalesTaskLog20250120120000
  implements MigrationInterface
{
  name = "AddIsSchedulerAndNullableUserIdToTelesalesTaskLog20250120120000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Thêm cột is_scheduler vào bảng telesales_task_log
    await queryRunner.query(`
      ALTER TABLE "telesales_task_log"
      ADD COLUMN "is_scheduler" boolean NOT NULL DEFAULT false
    `);

    // Thay đổi cột user_id từ NOT NULL thành nullable
    await queryRunner.query(`
      ALTER TABLE "telesales_task_log"
      ALTER COLUMN "user_id" DROP NOT NULL
    `);

    // Cập nhật foreign key constraint để cho phép SET NULL thay vì CASCADE
    await queryRunner.query(`
      ALTER TABLE "telesales_task_log"
      DROP CONSTRAINT IF EXISTS "FK_3188b407adde6ba7536c10b0ca3"
    `);

    await queryRunner.query(`
      ALTER TABLE "telesales_task_log"
      ADD CONSTRAINT "FK_3188b407adde6ba7536c10b0ca3"
      FOREIGN KEY ("user_id") REFERENCES "user"("id")
      ON DELETE SET NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Xóa foreign key constraint
    await queryRunner.query(`
      ALTER TABLE "telesales_task_log"
      DROP CONSTRAINT IF EXISTS "FK_3188b407adde6ba7536c10b0ca3"
    `);

    // Khôi phục user_id về NOT NULL (chỉ với các record có user_id không null)
    await queryRunner.query(`
      UPDATE "telesales_task_log"
      SET "user_id" = '00000000-0000-0000-0000-000000000000'
      WHERE "user_id" IS NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "telesales_task_log"
      ALTER COLUMN "user_id" SET NOT NULL
    `);

    // Khôi phục foreign key constraint với CASCADE
    await queryRunner.query(`
      ALTER TABLE "telesales_task_log"
      ADD CONSTRAINT "FK_3188b407adde6ba7536c10b0ca3"
      FOREIGN KEY ("user_id") REFERENCES "user"("id")
      ON DELETE CASCADE
    `);

    // Xóa cột is_scheduler
    await queryRunner.query(`
      ALTER TABLE "telesales_task_log"
      DROP COLUMN "is_scheduler"
    `);
  }
}

