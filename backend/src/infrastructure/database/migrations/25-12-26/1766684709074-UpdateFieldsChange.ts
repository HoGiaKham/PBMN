import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1766684709074 implements MigrationInterface {
    name = 'UpdateFieldsChange1766684709074'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_items" ADD "variant_id" character varying`);
        await queryRunner.query(`ALTER TABLE "order_shipment_items" ADD "variant_id" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipment_items" DROP COLUMN "variant_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "variant_id"`);
    }

}
