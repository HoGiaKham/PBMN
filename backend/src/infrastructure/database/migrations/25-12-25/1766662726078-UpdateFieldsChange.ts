import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1766662726078 implements MigrationInterface {
    name = 'UpdateFieldsChange1766662726078'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_product_attribute_product_code"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_product_attribute_product_code" ON "product_attribute" ("code", "product_id") `);
    }

}
