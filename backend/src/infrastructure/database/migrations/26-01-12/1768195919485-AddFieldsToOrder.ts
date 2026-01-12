import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFieldsToOrder1768195919485 implements MigrationInterface {
    name = 'AddFieldsToOrder1768195919485'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" ADD "vat_invoiced_at" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "vat_invoiced_at"`);
    }

}
