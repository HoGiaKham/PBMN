import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIsOldCustomerToTelesalesTask1763802227000 implements MigrationInterface {
    name = "AddIsOldCustomerToTelesalesTask1763802227000"

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_customers_phones_gin"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_task_phones_gin"`);
        await queryRunner.query(`DROP INDEX "public"."idx_conversation_phone_numbers_gin"`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD "is_old_customer" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'::jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP COLUMN "is_old_customer"`);
        await queryRunner.query(`CREATE INDEX "idx_conversation_phone_numbers_gin" ON "conversation" ("phone_numbers") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_task_phones_gin" ON "telesales_task" ("phones") `);
        await queryRunner.query(`CREATE INDEX "idx_customers_phones_gin" ON "customers" ("phones") `);
    }

}
