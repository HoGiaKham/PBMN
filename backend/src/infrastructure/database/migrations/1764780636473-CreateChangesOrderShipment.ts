import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateChangesOrderShipment1764780636473 implements MigrationInterface {
    name = 'CreateChangesOrderShipment1764780636473'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_fb7744b02af865e1cf3d329482"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "status"`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipments_status_enum" AS ENUM('pending', 'picking', 'picked', 'in_transit', 'out_for_delivery', 'delivered', 'failed_delivery', 'returning', 'returned', 'cancelled')`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "status" "public"."order_shipments_status_enum" NOT NULL DEFAULT 'pending'`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7cc29215f23aa7638030963511"`);
        await queryRunner.query(`ALTER TYPE "public"."orders_order_status_enum" RENAME TO "orders_order_status_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."orders_order_status_enum" AS ENUM('new', 'pending_shipment', 'confirmed', 'delivered', 'completed', 'cancelled')`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" TYPE "public"."orders_order_status_enum" USING "order_status"::"text"::"public"."orders_order_status_enum"`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" SET DEFAULT 'new'`);
        await queryRunner.query(`DROP TYPE "public"."orders_order_status_enum_old"`);
        await queryRunner.query(`CREATE INDEX "IDX_fb7744b02af865e1cf3d329482" ON "order_shipments" ("status") `);
        await queryRunner.query(`CREATE INDEX "IDX_7cc29215f23aa7638030963511" ON "orders" ("order_status", "created_at") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_7cc29215f23aa7638030963511"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_fb7744b02af865e1cf3d329482"`);
        await queryRunner.query(`CREATE TYPE "public"."orders_order_status_enum_old" AS ENUM('new', 'need_attention', 'restocking', 'confirmed', 'packaging', 'waiting_for_pickup', 'shipped', 'delivered', 'collected_money', 'completed', 'returning', 'exchanging', 'partial_return', 'returned', 'exchanged', 'cancelled', 'deleted_recently')`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" TYPE "public"."orders_order_status_enum_old" USING "order_status"::"text"::"public"."orders_order_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" SET DEFAULT 'new'`);
        await queryRunner.query(`DROP TYPE "public"."orders_order_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."orders_order_status_enum_old" RENAME TO "orders_order_status_enum"`);
        await queryRunner.query(`CREATE INDEX "IDX_7cc29215f23aa7638030963511" ON "orders" ("created_at", "order_status") `);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "status"`);
        await queryRunner.query(`DROP TYPE "public"."order_shipments_status_enum"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "status" character varying(50) NOT NULL DEFAULT 'pending'`);
        await queryRunner.query(`CREATE INDEX "IDX_fb7744b02af865e1cf3d329482" ON "order_shipments" ("status") `);
    }

}
