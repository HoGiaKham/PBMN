import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFielsChange1765533099045 implements MigrationInterface {
    name = 'UpdateFielsChange1765533099045'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" DROP COLUMN "account_id"`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "source_order_code" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "source_code" SET NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "source_code" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "source_order_code"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ADD "account_id" uuid`);
    }

}
