import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateModuleIntegration1764307346106 implements MigrationInterface {
    name = 'CreateModuleIntegration1764307346106'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."integration_configs_type_enum" AS ENUM('shipping', 'accounting')`);
        await queryRunner.query(`CREATE TYPE "public"."integration_configs_provider_enum" AS ENUM('ghn', 'ghtk', 'viettel_post', 'misa')`);
        await queryRunner.query(`CREATE TABLE "integration_configs" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "type" "public"."integration_configs_type_enum" NOT NULL, "provider" "public"."integration_configs_provider_enum" NOT NULL, "name" character varying(255) NOT NULL, "is_active" boolean NOT NULL DEFAULT true, "config" json NOT NULL, "description" text, "priority" integer NOT NULL DEFAULT '0', "metadata" json, CONSTRAINT "PK_5ca9b0024e0f8a3f00222bbe09d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_b5c773a062be44b4a9af65e830" ON "integration_configs" ("type", "is_active") `);
        await queryRunner.query(`CREATE INDEX "IDX_cff260602659756d482f196e03" ON "integration_configs" ("provider", "name") `);
        await queryRunner.query(`CREATE INDEX "IDX_f2f594ecc5a1785adf83f40d85" ON "integration_configs" ("provider", "is_active") `);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TYPE "public"."order_shipments_shipping_provider_enum" RENAME TO "order_shipments_shipping_provider_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipments_shipping_provider_enum" AS ENUM('ghn', 'ghtk', 'viettel_post')`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "shipping_provider" TYPE "public"."order_shipments_shipping_provider_enum" USING "shipping_provider"::"text"::"public"."order_shipments_shipping_provider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."order_shipments_shipping_provider_enum_old"`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipments_shipping_provider_enum_old" AS ENUM('ghn', 'ghtk', 'vnpost', 'viettel_post', 'j_and_t', 'ninja_van', 'grab', 'other')`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "shipping_provider" TYPE "public"."order_shipments_shipping_provider_enum_old" USING "shipping_provider"::"text"::"public"."order_shipments_shipping_provider_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."order_shipments_shipping_provider_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."order_shipments_shipping_provider_enum_old" RENAME TO "order_shipments_shipping_provider_enum"`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f2f594ecc5a1785adf83f40d85"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cff260602659756d482f196e03"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b5c773a062be44b4a9af65e830"`);
        await queryRunner.query(`DROP TABLE "integration_configs"`);
        await queryRunner.query(`DROP TYPE "public"."integration_configs_provider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."integration_configs_type_enum"`);
    }

}
