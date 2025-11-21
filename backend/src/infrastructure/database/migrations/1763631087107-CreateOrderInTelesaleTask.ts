import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateOrderInTelesaleTask1763631087107 implements MigrationInterface {
    name = 'CreateOrderInTelesaleTask1763631087107'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD "order_id" uuid`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '{"international":[],"national":[],"raw":[]}'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '{"international":[],"national":[],"raw":[]}'::jsonb`);
        await queryRunner.query(`CREATE INDEX "idx_telesales_task_order_id" ON "telesales_task" ("order_id") `);
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD CONSTRAINT "FK_2a65f83982cd53885d24d88eb77" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP CONSTRAINT "FK_2a65f83982cd53885d24d88eb77"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_task_order_id"`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '{"raw": [], "national": [], "international": []}'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '{"raw": [], "national": [], "international": []}'`);
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP COLUMN "order_id"`);
    }

}
