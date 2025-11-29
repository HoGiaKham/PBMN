import { MigrationInterface, QueryRunner } from "typeorm";

export class FeatModuleOrder1764392002157 implements MigrationInterface {
    name = 'FeatModuleOrder1764392002157'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "address_wards" DROP CONSTRAINT "FK_3d1ef92876a28d10ac2d3fe766b"`);
        await queryRunner.query(`ALTER TABLE "address_districts" DROP CONSTRAINT "FK_9d451638507b11822dc411a2dfe"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "shipped_at"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "shipping_address"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "estimated_delivery_date"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "actual_delivery_date"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "confirmed_at"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "delivered_at"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "cancelled_at"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "status_updated_at"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "weight" numeric(10,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "length" numeric(10,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "width" numeric(10,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "height" numeric(10,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "map_address" jsonb`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "pickup_location" jsonb`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "cancel_reason" text`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "status_timeline" jsonb`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "shipping_address_line" character varying(500)`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "shipping_province_id" uuid`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "shipping_district_id" uuid`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "shipping_ward_id" uuid`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "shipping_country" character varying(10) NOT NULL DEFAULT 'VN'`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "total_weight" numeric(12,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "status_timeline" jsonb`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "is_editable" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "address_wards" ALTER COLUMN "code" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "address_wards" ALTER COLUMN "district_id" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "address_districts" ALTER COLUMN "code" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "address_districts" ALTER COLUMN "province_id" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "address_provinces" ALTER COLUMN "code" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "shipping_address"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "shipping_address" jsonb`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "metadata"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "metadata" jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "address_wards" ADD CONSTRAINT "FK_c92dce9073baf214a7966d1b373" FOREIGN KEY ("district_id") REFERENCES "address_districts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "address_districts" ADD CONSTRAINT "FK_b82265e76c1d12de3f898b17e1d" FOREIGN KEY ("province_id") REFERENCES "address_provinces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_1d034883ec7e4d4cb739ee766e8" FOREIGN KEY ("shipping_province_id") REFERENCES "address_provinces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_1194245f388fc2643f81c66ba7d" FOREIGN KEY ("shipping_district_id") REFERENCES "address_districts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_c5ddf3cf020607b85e9a8001e8f" FOREIGN KEY ("shipping_ward_id") REFERENCES "address_wards"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_c5ddf3cf020607b85e9a8001e8f"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_1194245f388fc2643f81c66ba7d"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_1d034883ec7e4d4cb739ee766e8"`);
        await queryRunner.query(`ALTER TABLE "address_districts" DROP CONSTRAINT "FK_b82265e76c1d12de3f898b17e1d"`);
        await queryRunner.query(`ALTER TABLE "address_wards" DROP CONSTRAINT "FK_c92dce9073baf214a7966d1b373"`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "metadata"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "metadata" json`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "shipping_address"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "shipping_address" json`);
        await queryRunner.query(`ALTER TABLE "address_provinces" ALTER COLUMN "code" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "address_districts" ALTER COLUMN "province_id" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "address_districts" ALTER COLUMN "code" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "address_wards" ALTER COLUMN "district_id" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "address_wards" ALTER COLUMN "code" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "is_editable"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "status_timeline"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "total_weight"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "shipping_country"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "shipping_ward_id"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "shipping_district_id"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "shipping_province_id"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "shipping_address_line"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "status_timeline"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "cancel_reason"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "pickup_location"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "map_address"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "height"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "width"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "length"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "weight"`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "status_updated_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "cancelled_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "delivered_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "confirmed_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "actual_delivery_date" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "estimated_delivery_date" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "shipping_address" json`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "shipped_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "address_districts" ADD CONSTRAINT "FK_9d451638507b11822dc411a2dfe" FOREIGN KEY ("province_id") REFERENCES "address_provinces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "address_wards" ADD CONSTRAINT "FK_3d1ef92876a28d10ac2d3fe766b" FOREIGN KEY ("district_id") REFERENCES "address_districts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
