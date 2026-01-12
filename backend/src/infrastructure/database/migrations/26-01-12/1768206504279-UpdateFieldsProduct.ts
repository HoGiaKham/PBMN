import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsProduct1768206504279 implements MigrationInterface {
    name = 'UpdateFieldsProduct1768206504279'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_730b4d5189736f57e2c17bbf17"`);
        await queryRunner.query(`ALTER TABLE "product_accessory" ADD "main_variant_id" uuid`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_b8d2a999c61f18982d17ba66ea" ON "product_accessory" ("main_product_id", "main_variant_id", "accessory_product_id", "accessory_variant_id") `);
        await queryRunner.query(`CREATE INDEX "idx_product_accessory_main_variant_id" ON "product_accessory" ("main_variant_id") `);
        await queryRunner.query(`ALTER TABLE "product_accessory" ADD CONSTRAINT "FK_d7b26c8de6d8d7e93730c992390" FOREIGN KEY ("main_variant_id") REFERENCES "product_variant"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_accessory" DROP CONSTRAINT "FK_d7b26c8de6d8d7e93730c992390"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_accessory_main_variant_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b8d2a999c61f18982d17ba66ea"`);
        await queryRunner.query(`ALTER TABLE "product_accessory" DROP COLUMN "main_variant_id"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_730b4d5189736f57e2c17bbf17" ON "product_accessory" ("main_product_id", "accessory_product_id", "accessory_variant_id") `);
    }

}
