import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsOrder1769187809302 implements MigrationInterface {
    name = 'UpdateFieldsOrder1769187809302'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_conversation_ad_click_adId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_conversation_ad_click_channel"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_conversation_ad_click_channel_timestamp"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_conversation_ad_click_psid"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_conversation_ad_click_timestamp"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "discount" numeric(15,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "customer_tax_code" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "disable_generate_invoice" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`CREATE INDEX "IDX_conversation_ad_click_psid_timestamp" ON "conversation_ad_click" ("psid", "timestamp") `);
        await queryRunner.query(`ALTER TABLE "order_shipment_history" ADD CONSTRAINT "FK_8b8c3bf4b109fe7c8ebdb369838" FOREIGN KEY ("changed_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipment_history" DROP CONSTRAINT "FK_8b8c3bf4b109fe7c8ebdb369838"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_conversation_ad_click_psid_timestamp"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "disable_generate_invoice"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "customer_tax_code"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "discount"`);
        await queryRunner.query(`CREATE INDEX "IDX_conversation_ad_click_timestamp" ON "conversation_ad_click" ("timestamp") `);
        await queryRunner.query(`CREATE INDEX "IDX_conversation_ad_click_psid" ON "conversation_ad_click" ("psid") `);
        await queryRunner.query(`CREATE INDEX "IDX_conversation_ad_click_channel_timestamp" ON "conversation_ad_click" ("channel_id", "timestamp") `);
        await queryRunner.query(`CREATE INDEX "IDX_conversation_ad_click_channel" ON "conversation_ad_click" ("channel_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_conversation_ad_click_adId" ON "conversation_ad_click" ("ad_id") `);
    }

}
