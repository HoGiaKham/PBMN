import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldChanges1767689747016 implements MigrationInterface {
    name = 'UpdateFieldChanges1767689747016'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN "code"`);
        await queryRunner.query(`ALTER TABLE "product_variant" ADD "code" character varying(30)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_variant" DROP COLUMN "code"`);
        await queryRunner.query(`ALTER TABLE "product_variant" ADD "code" character varying`);
    }

}
