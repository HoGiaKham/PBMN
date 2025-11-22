import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePermissionInTelesaleFlow1763701936666 implements MigrationInterface {
    name = 'CreatePermissionInTelesaleFlow1763701936666'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user" ADD "can_receive_tasks" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user" ADD "can_manage_tasks" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '{"international":[],"national":[],"raw":[]}'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '{"international":[],"national":[],"raw":[]}'::jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '{"raw": [], "national": [], "international": []}'`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '{"raw": [], "national": [], "international": []}'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user" DROP COLUMN "can_manage_tasks"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user" DROP COLUMN "can_receive_tasks"`);
    }

}
