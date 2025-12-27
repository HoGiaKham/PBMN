import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsUnique1764817178451 implements MigrationInterface {
    name = 'UpdateFieldsUnique1764817178451'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "estimated_delivery_date"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "actual_delivery_date"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "shipped_at"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "map_address"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "pickup_location"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "shipping_address"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "customer" jsonb`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "pick" jsonb`);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_address_mappings_provider_type_address_internal" ON "address_mappings" ("provider", "address_type", "provider_address_id", "internal_id") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_address_mappings_provider_type_address_internal"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "pick"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "customer"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "shipping_address" jsonb`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "pickup_location" jsonb`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "map_address" jsonb`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "shipped_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "actual_delivery_date" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "estimated_delivery_date" TIMESTAMP WITH TIME ZONE`);
    }

}
