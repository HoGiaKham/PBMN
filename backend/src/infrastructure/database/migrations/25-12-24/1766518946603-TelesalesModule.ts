import { MigrationInterface, QueryRunner } from "typeorm";

export class TelesalesModule1766518946603 implements MigrationInterface {
    name = 'TelesalesModule1766518946603'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD "order_created_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`CREATE INDEX "idx_telesales_task_order_created_at" ON "telesales_task" ("order_created_at") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_task_order_created_at"`);
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP COLUMN "order_created_at"`);
    }

}
