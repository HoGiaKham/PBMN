import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateSKUProductVariant1766824378159 implements MigrationInterface {
    name = 'UpdateSKUProductVariant1766824378159'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_variant" ALTER COLUMN "sku" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_variant" ALTER COLUMN "sku" SET NOT NULL`);
    }

}
