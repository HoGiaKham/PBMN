import { MigrationInterface, QueryRunner } from "typeorm";

export class AddVariantNameField1766560048923 implements MigrationInterface {
    name = 'AddVariantNameField1766560048923'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_variant" ADD "name" character varying(255)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN "name"`);
    }

}
