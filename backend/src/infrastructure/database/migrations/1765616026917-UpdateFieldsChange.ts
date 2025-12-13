import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1765616026917 implements MigrationInterface {
    name = 'UpdateFieldsChange1765616026917'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "status_changed_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "status_changed_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TYPE "public"."order_shipments_status_enum" RENAME TO "order_shipments_status_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipments_status_enum" AS ENUM('draft', 'pending', 'picking', 'picked', 'delivering', 'delivered', 'failed_delivery', 'returning', 'returned', 'cancelled')`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" TYPE "public"."order_shipments_status_enum" USING "status"::"text"::"public"."order_shipments_status_enum"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" SET DEFAULT 'draft'`);
        await queryRunner.query(`DROP TYPE "public"."order_shipments_status_enum_old"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7cc29215f23aa7638030963511"`);
        await queryRunner.query(`ALTER TYPE "public"."orders_order_status_enum" RENAME TO "orders_order_status_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."orders_order_status_enum" AS ENUM('new', 'confirmed', 'pending_shipment', 'delivered', 'failed_delivery', 'returned', 'completed', 'cancelled')`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" TYPE "public"."orders_order_status_enum" USING "order_status"::"text"::"public"."orders_order_status_enum"`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" SET DEFAULT 'new'`);
        await queryRunner.query(`DROP TYPE "public"."orders_order_status_enum_old"`);
        await queryRunner.query(`CREATE INDEX "IDX_7cc29215f23aa7638030963511" ON "orders" ("order_status", "created_at") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_7cc29215f23aa7638030963511"`);
        await queryRunner.query(`CREATE TYPE "public"."orders_order_status_enum_old" AS ENUM('cancelled', 'completed', 'confirmed', 'delivered', 'new', 'pending_shipment')`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" TYPE "public"."orders_order_status_enum_old" USING "order_status"::"text"::"public"."orders_order_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" SET DEFAULT 'new'`);
        await queryRunner.query(`DROP TYPE "public"."orders_order_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."orders_order_status_enum_old" RENAME TO "orders_order_status_enum"`);
        await queryRunner.query(`CREATE INDEX "IDX_7cc29215f23aa7638030963511" ON "orders" ("created_at", "order_status") `);
        await queryRunner.query(`CREATE TYPE "public"."order_shipments_status_enum_old" AS ENUM('cancelled', 'delivered', 'draft', 'failed_delivery', 'in_transit', 'out_for_delivery', 'pending', 'picked', 'picking', 'returned', 'returning')`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" TYPE "public"."order_shipments_status_enum_old" USING "status"::"text"::"public"."order_shipments_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" SET DEFAULT 'draft'`);
        await queryRunner.query(`DROP TYPE "public"."order_shipments_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."order_shipments_status_enum_old" RENAME TO "order_shipments_status_enum"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "status_changed_at"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "status_changed_at"`);
    }

}
