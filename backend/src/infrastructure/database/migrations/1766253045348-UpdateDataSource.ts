import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateDataSource1766253045348 implements MigrationInterface {
    name = 'UpdateDataSource1766253045348'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_flow_data_approved"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_flow_data_need_approve"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" DROP COLUMN "need_approve"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" DROP COLUMN "approved"`);
        await queryRunner.query(`CREATE TYPE "public"."telesales_flow_data_approve_status_enum" AS ENUM('pending', 'waiting_approval', 'approved', 'rejected')`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" ADD "approve_status" "public"."telesales_flow_data_approve_status_enum" NOT NULL DEFAULT 'pending'`);
        await queryRunner.query(`ALTER TYPE "public"."telesales_flow_data_type_enum" RENAME TO "telesales_flow_data_type_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."telesales_flow_data_type_enum" AS ENUM('hotline', 'ladi_page')`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" ALTER COLUMN "type" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" ALTER COLUMN "type" TYPE "public"."telesales_flow_data_type_enum" USING "type"::"text"::"public"."telesales_flow_data_type_enum"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" ALTER COLUMN "type" SET DEFAULT 'hotline'`);
        await queryRunner.query(`DROP TYPE "public"."telesales_flow_data_type_enum_old"`);
        await queryRunner.query(`CREATE INDEX "idx_telesales_flow_data_approve_status" ON "telesales_flow_data" ("approve_status") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_flow_data_approve_status"`);
        await queryRunner.query(`CREATE TYPE "public"."telesales_flow_data_type_enum_old" AS ENUM('hotline')`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" ALTER COLUMN "type" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" ALTER COLUMN "type" TYPE "public"."telesales_flow_data_type_enum_old" USING "type"::"text"::"public"."telesales_flow_data_type_enum_old"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" ALTER COLUMN "type" SET DEFAULT 'hotline'`);
        await queryRunner.query(`DROP TYPE "public"."telesales_flow_data_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."telesales_flow_data_type_enum_old" RENAME TO "telesales_flow_data_type_enum"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" DROP COLUMN "approve_status"`);
        await queryRunner.query(`DROP TYPE "public"."telesales_flow_data_approve_status_enum"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" ADD "approved" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" ADD "need_approve" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`CREATE INDEX "idx_telesales_flow_data_need_approve" ON "telesales_flow_data" ("need_approve") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_flow_data_approved" ON "telesales_flow_data" ("approved") `);
    }

}
