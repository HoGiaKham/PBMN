import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1766682438543 implements MigrationInterface {
    name = 'UpdateFieldsChange1766682438543'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_product_variant_product_value_hash_unique"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_product_variant_product_value_hash_unique" ON "product_variant" ("attribute_value_hash", "product_id") `);
    }

}
