import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateFlowIdInTelesaleTask1763968274740 implements MigrationInterface {
    name = 'CreateFlowIdInTelesaleTask1763968274740'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD "flow_id" uuid`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`CREATE INDEX "idx_telesales_task_flow_id" ON "telesales_task" ("flow_id") `);
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD CONSTRAINT "FK_c5cbcf226ff07a4742642a21688" FOREIGN KEY ("flow_id") REFERENCES "telesales_flow_assignment"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP CONSTRAINT "FK_c5cbcf226ff07a4742642a21688"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_task_flow_id"`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP COLUMN "flow_id"`);
    }

}
