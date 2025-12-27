import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1764927973647 implements MigrationInterface {
    name = 'UpdateFieldsChange1764927973647'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "order_shipment_items" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "shipment_id" uuid NOT NULL, "order_item_id" uuid, "title" character varying NOT NULL, "subtitle" text, "quantity" integer NOT NULL, "price" numeric(15,2) NOT NULL, "weight" numeric(10,2) NOT NULL DEFAULT '0', "length" numeric(10,2) NOT NULL DEFAULT '0', "width" numeric(10,2) NOT NULL DEFAULT '0', "height" numeric(10,2) NOT NULL DEFAULT '0', "sku" character varying, "product_id" character varying, "image_url" character varying, CONSTRAINT "PK_fa842ab0674c27c9b937a511074" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_a9d223d59ca0dc5543ab3671b0" ON "order_shipment_items" ("order_item_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_9faebb6eaecc099510185c8d26" ON "order_shipment_items" ("shipment_id") `);
        await queryRunner.query(`ALTER TABLE "order_shipment_items" ADD CONSTRAINT "FK_9faebb6eaecc099510185c8d267" FOREIGN KEY ("shipment_id") REFERENCES "order_shipments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "order_shipment_items" ADD CONSTRAINT "FK_a9d223d59ca0dc5543ab3671b04" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipment_items" DROP CONSTRAINT "FK_a9d223d59ca0dc5543ab3671b04"`);
        await queryRunner.query(`ALTER TABLE "order_shipment_items" DROP CONSTRAINT "FK_9faebb6eaecc099510185c8d267"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9faebb6eaecc099510185c8d26"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a9d223d59ca0dc5543ab3671b0"`);
        await queryRunner.query(`DROP TABLE "order_shipment_items"`);
    }

}
