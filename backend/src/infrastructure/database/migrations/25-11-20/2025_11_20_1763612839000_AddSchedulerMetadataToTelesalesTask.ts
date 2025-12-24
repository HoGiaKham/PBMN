import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSchedulerMetadataToTelesalesTask1763612839000
  implements MigrationInterface
{
  name = "AddSchedulerMetadataToTelesalesTask1763612839000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Thêm cột scheduler_metadata vào bảng telesales_task
    await queryRunner.query(`
      ALTER TABLE "telesales_task"
      ADD COLUMN "scheduler_metadata" jsonb NULL DEFAULT '[]'::jsonb
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Xóa cột scheduler_metadata khỏi bảng telesales_task
    await queryRunner.query(`
      ALTER TABLE "telesales_task"
      DROP COLUMN "scheduler_metadata"
    `);
  }
}

