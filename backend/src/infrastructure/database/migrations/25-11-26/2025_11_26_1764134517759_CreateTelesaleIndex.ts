import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateTelesaleIndex1764134517759 implements MigrationInterface {
    name = 'CreateTelesaleIndex1764134517759'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`CREATE INDEX "idx_telesales_task_pending_updated" ON "telesales_task" ("is_pending_interaction", "updated_at") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_task_group_user_id" ON "telesales_task" ("group_user_id") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_task_updated_at" ON "telesales_task" ("updated_at") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_task_created_at" ON "telesales_task" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_task_is_complete" ON "telesales_task" ("is_complete") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_task_is_complete"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_task_created_at"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_task_updated_at"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_task_group_user_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_task_pending_updated"`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
    }

}
