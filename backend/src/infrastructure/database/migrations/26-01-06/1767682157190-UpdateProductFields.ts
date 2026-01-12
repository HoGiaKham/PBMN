import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateProductFields1767682157190 implements MigrationInterface {
    name = 'UpdateProductFields1767682157190'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_product_code_unique"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_variant_code_unique"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_product_variant_code_unique" ON "product_variant" ("code") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_product_code_unique" ON "product" ("code") `);
    }

}
