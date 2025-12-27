import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateFieldsMissingOrderShipping1764769723558 implements MigrationInterface {
    name = 'CreateFieldsMissingOrderShipping1764769723558'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_conversation_phone_numbers_gin"`);
        await queryRunner.query(`DROP INDEX "public"."idx_conversation_user_name_gin_trgm"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "created_by" uuid`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "current_shipment_id" uuid`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD CONSTRAINT "FK_1c9190991d6172d1cfc6a633dd1" FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_297d66f42063913698661f56cc9" FOREIGN KEY ("current_shipment_id") REFERENCES "order_shipments"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_297d66f42063913698661f56cc9"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP CONSTRAINT "FK_1c9190991d6172d1cfc6a633dd1"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "current_shipment_id"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "created_by"`);
        await queryRunner.query(`CREATE INDEX "idx_conversation_user_name_gin_trgm" ON "conversation" ("user_name") `);
        await queryRunner.query(`CREATE INDEX "idx_conversation_phone_numbers_gin" ON "conversation" ("phone_numbers") `);
    }

}
