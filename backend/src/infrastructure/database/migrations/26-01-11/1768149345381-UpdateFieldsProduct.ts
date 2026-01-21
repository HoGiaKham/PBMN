import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsProduct1768149345381 implements MigrationInterface {
    name = 'UpdateFieldsProduct1768149345381'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "product_accessory" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "main_product_id" uuid NOT NULL, "accessory_product_id" uuid NOT NULL, "quantity" integer NOT NULL DEFAULT '1', "is_gift" boolean NOT NULL DEFAULT false, "note" character varying(500), CONSTRAINT "PK_95f75a4224eafb2292df1b05bef" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_f2946b03b60ca821e225a71218" ON "product_accessory" ("main_product_id", "accessory_product_id") `);
        await queryRunner.query(`CREATE INDEX "idx_product_accessory_accessory_product_id" ON "product_accessory" ("accessory_product_id") `);
        await queryRunner.query(`CREATE INDEX "idx_product_accessory_main_product_id" ON "product_accessory" ("main_product_id") `);
        await queryRunner.query(`ALTER TABLE "product_accessory" ADD CONSTRAINT "FK_8678bb417d898fa097c7e1cfadd" FOREIGN KEY ("main_product_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "product_accessory" ADD CONSTRAINT "FK_b99d83a68e67bb78859dc03e2ee" FOREIGN KEY ("accessory_product_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_accessory" DROP CONSTRAINT "FK_b99d83a68e67bb78859dc03e2ee"`);
        await queryRunner.query(`ALTER TABLE "product_accessory" DROP CONSTRAINT "FK_8678bb417d898fa097c7e1cfadd"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_accessory_main_product_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_accessory_accessory_product_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f2946b03b60ca821e225a71218"`);
        await queryRunner.query(`DROP TABLE "product_accessory"`);
    }

}
