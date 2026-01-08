import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateProductFields1767684125184 implements MigrationInterface {
    name = 'UpdateProductFields1767684125184'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product" ADD "tax_percent" numeric(5,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "product_variant" ADD "tax_percent" numeric(5,2) NOT NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN "tax_percent"`);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "tax_percent"`);
    }

}
