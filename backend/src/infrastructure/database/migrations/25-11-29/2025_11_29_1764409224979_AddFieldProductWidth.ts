import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFieldProductWidth1764409224979 implements MigrationInterface {
    name = 'AddFieldProductWidth1764409224979'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product" ADD "weight" numeric(10,2) DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "product" ADD "length" numeric(10,2) DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "product" ADD "width" numeric(10,2) DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "product" ADD "height" numeric(10,2) DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "height"`);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "width"`);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "length"`);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "weight"`);
    }

}
