import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1766818250621 implements MigrationInterface {
    name = 'UpdateFieldsChange1766818250621'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "variant_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "variant_id" uuid`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD CONSTRAINT "FK_db2d0ea722e16e0fe8ab3bce111" FOREIGN KEY ("variant_id") REFERENCES "product_variant"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_items" DROP CONSTRAINT "FK_db2d0ea722e16e0fe8ab3bce111"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "variant_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "variant_id" character varying`);
    }

}
