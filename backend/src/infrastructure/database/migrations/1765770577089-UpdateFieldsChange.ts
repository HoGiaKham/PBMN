import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1765770577089 implements MigrationInterface {
    name = 'UpdateFieldsChange1765770577089'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "reason_delivery_failed" text`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "provider_shipping_status" character varying(100)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "provider_shipping_status"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "reason_delivery_failed"`);
    }

}
