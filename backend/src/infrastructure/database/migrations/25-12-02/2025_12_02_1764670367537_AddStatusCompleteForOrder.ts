import { MigrationInterface, QueryRunner } from "typeorm";

export class AddStatusCompleteForOrder1764670367537 implements MigrationInterface {
    name = 'AddStatusCompleteForOrder1764670367537'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7cc29215f23aa7638030963511"`);
        await queryRunner.query(`ALTER TYPE "public"."orders_order_status_enum" RENAME TO "orders_order_status_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."orders_order_status_enum" AS ENUM('new', 'need_attention', 'restocking', 'confirmed', 'packaging', 'waiting_for_pickup', 'shipped', 'delivered', 'collected_money', 'completed', 'returning', 'exchanging', 'partial_return', 'returned', 'exchanged', 'cancelled', 'deleted_recently')`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" TYPE "public"."orders_order_status_enum" USING "order_status"::"text"::"public"."orders_order_status_enum"`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" SET DEFAULT 'new'`);
        await queryRunner.query(`DROP TYPE "public"."orders_order_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`CREATE INDEX "IDX_7cc29215f23aa7638030963511" ON "orders" ("order_status", "created_at") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_7cc29215f23aa7638030963511"`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`CREATE TYPE "public"."orders_order_status_enum_old" AS ENUM('new', 'need_attention', 'restocking', 'confirmed', 'packaging', 'waiting_for_pickup', 'shipped', 'delivered', 'collected_money', 'returning', 'exchanging', 'partial_return', 'returned', 'exchanged', 'cancelled', 'deleted_recently')`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" TYPE "public"."orders_order_status_enum_old" USING "order_status"::"text"::"public"."orders_order_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "order_status" SET DEFAULT 'new'`);
        await queryRunner.query(`DROP TYPE "public"."orders_order_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."orders_order_status_enum_old" RENAME TO "orders_order_status_enum"`);
        await queryRunner.query(`CREATE INDEX "IDX_7cc29215f23aa7638030963511" ON "orders" ("created_at", "order_status") `);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
    }

}
