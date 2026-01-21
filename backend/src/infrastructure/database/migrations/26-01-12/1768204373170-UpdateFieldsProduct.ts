import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsProduct1768204373170 implements MigrationInterface {
    name = 'UpdateFieldsProduct1768204373170'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_f2946b03b60ca821e225a71218"`);
        await queryRunner.query(`ALTER TABLE "product_accessory" ADD "accessory_variant_id" uuid`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_730b4d5189736f57e2c17bbf17" ON "product_accessory" ("main_product_id", "accessory_product_id", "accessory_variant_id") `);
        await queryRunner.query(`CREATE INDEX "idx_product_accessory_accessory_variant_id" ON "product_accessory" ("accessory_variant_id") `);
        await queryRunner.query(`ALTER TABLE "product_accessory" ADD CONSTRAINT "FK_8d0c648c4617db6f63dadda63da" FOREIGN KEY ("accessory_variant_id") REFERENCES "product_variant"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_accessory" DROP CONSTRAINT "FK_8d0c648c4617db6f63dadda63da"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_accessory_accessory_variant_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_730b4d5189736f57e2c17bbf17"`);
        await queryRunner.query(`ALTER TABLE "product_accessory" DROP COLUMN "accessory_variant_id"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_f2946b03b60ca821e225a71218" ON "product_accessory" ("main_product_id", "accessory_product_id") `);
    }

}
