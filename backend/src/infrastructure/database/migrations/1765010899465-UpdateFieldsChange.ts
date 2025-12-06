import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1765010899465 implements MigrationInterface {
    name = 'UpdateFieldsChange1765010899465'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_fb7744b02af865e1cf3d329482"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_53757095ff7e35139fa3408c25"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2b9ea202e8ed0c57ae7896f658"`);
        await queryRunner.query(`ALTER TYPE "public"."order_shipments_status_enum" RENAME TO "order_shipments_status_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipments_status_enum" AS ENUM('draft', 'pending', 'picking', 'picked', 'in_transit', 'out_for_delivery', 'delivered', 'failed_delivery', 'returning', 'returned', 'cancelled')`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" TYPE "public"."order_shipments_status_enum" USING "status"::"text"::"public"."order_shipments_status_enum"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" SET DEFAULT 'draft'`);
        await queryRunner.query(`DROP TYPE "public"."order_shipments_status_enum_old"`);
        await queryRunner.query(`CREATE INDEX "idx_order_shipments_status" ON "order_shipments" ("status") `);
        await queryRunner.query(`CREATE INDEX "idx_order_shipments_tracking_number" ON "order_shipments" ("tracking_number") `);
        await queryRunner.query(`CREATE INDEX "idx_order_shipments_order_id" ON "order_shipments" ("order_id") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_order_shipments_order_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_order_shipments_tracking_number"`);
        await queryRunner.query(`DROP INDEX "public"."idx_order_shipments_status"`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipments_status_enum_old" AS ENUM('pending', 'picking', 'picked', 'in_transit', 'out_for_delivery', 'delivered', 'failed_delivery', 'returning', 'returned', 'cancelled')`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" TYPE "public"."order_shipments_status_enum_old" USING "status"::"text"::"public"."order_shipments_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "status" SET DEFAULT 'pending'`);
        await queryRunner.query(`DROP TYPE "public"."order_shipments_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."order_shipments_status_enum_old" RENAME TO "order_shipments_status_enum"`);
        await queryRunner.query(`CREATE INDEX "IDX_2b9ea202e8ed0c57ae7896f658" ON "order_shipments" ("order_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_53757095ff7e35139fa3408c25" ON "order_shipments" ("tracking_number") `);
        await queryRunner.query(`CREATE INDEX "IDX_fb7744b02af865e1cf3d329482" ON "order_shipments" ("status") `);
    }

}
