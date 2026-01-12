import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateProductFields1767681106772 implements MigrationInterface {
    name = 'UpdateProductFields1767681106772'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product" ADD "code" character varying`);
        await queryRunner.query(`ALTER TABLE "product_variant" ADD "code" character varying`);
        await queryRunner.query(`ALTER TABLE "product_variant" DROP CONSTRAINT "UQ_f4dc2c0888b66d547c175f090e2"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_product_code_unique" ON "product" ("code") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_product_variant_code_unique" ON "product_variant" ("code") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_product_variant_sku_unique" ON "product_variant" ("sku") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_product_variant_sku_unique"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_variant_code_unique"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_code_unique"`);
        await queryRunner.query(`ALTER TABLE "product_variant" ADD CONSTRAINT "UQ_f4dc2c0888b66d547c175f090e2" UNIQUE ("sku")`);
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN "code"`);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "code"`);
    }

}
