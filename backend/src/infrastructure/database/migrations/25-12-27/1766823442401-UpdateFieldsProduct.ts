import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsProduct1766823442401 implements MigrationInterface {
    name = 'UpdateFieldsProduct1766823442401'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_variant" ADD "tax_name" character varying`);
        await queryRunner.query(`ALTER TABLE "product_variant" ADD "unit" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "product_variant" ADD "weight" numeric(10,2) DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "product_variant" ADD "length" numeric(10,2) DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "product_variant" ADD "width" numeric(10,2) DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "product_variant" ADD "height" numeric(10,2) DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN "height"`);
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN "width"`);
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN "length"`);
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN "weight"`);
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN "unit"`);
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN "tax_name"`);
    }

}
