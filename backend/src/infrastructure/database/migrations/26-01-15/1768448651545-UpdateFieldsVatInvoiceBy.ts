import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsVatInvoiceBy1768448651545 implements MigrationInterface {
    name = 'UpdateFieldsVatInvoiceBy1768448651545'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" ADD "vat_invoiced_by" uuid`);
        await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_83bd4b6dc56b4da710dd61dd574" FOREIGN KEY ("vat_invoiced_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_83bd4b6dc56b4da710dd61dd574"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "vat_invoiced_by"`);
    }

}
