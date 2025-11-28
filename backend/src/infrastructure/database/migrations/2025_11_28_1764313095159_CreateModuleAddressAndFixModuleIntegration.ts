import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateModuleAddressAndFixModuleIntegration1764313095159 implements MigrationInterface {
    name = 'CreateModuleAddressAndFixModuleIntegration1764313095159'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "provinces" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "name" character varying(255) NOT NULL, "code" character varying(10) NOT NULL, CONSTRAINT "UQ_f4b684af62d5cb3aa174f6b9b8a" UNIQUE ("code"), CONSTRAINT "PK_2e4260eedbcad036ec53222e0c7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_provinces_code_unique" ON "provinces" ("code") `);
        await queryRunner.query(`CREATE TABLE "districts" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "name" character varying(255) NOT NULL, "code" character varying(10) NOT NULL, "province_id" uuid NOT NULL, CONSTRAINT "UQ_8e9d73424149b43b38244f75528" UNIQUE ("code"), CONSTRAINT "PK_972a72ff4e3bea5c7f43a2b98af" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_districts_province" ON "districts" ("province_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_districts_code_unique" ON "districts" ("code") `);
        await queryRunner.query(`CREATE TABLE "wards" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "name" character varying(255) NOT NULL, "code" character varying(10) NOT NULL, "district_id" uuid NOT NULL, CONSTRAINT "UQ_24f16d2207b1dcb6ce07d81d20f" UNIQUE ("code"), CONSTRAINT "PK_f67afa72e02ac056570c0dde279" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_wards_district" ON "wards" ("district_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_wards_code_unique" ON "wards" ("code") `);
        await queryRunner.query(`CREATE TYPE "public"."address_mappings_address_type_enum" AS ENUM('province', 'district', 'ward')`);
        await queryRunner.query(`CREATE TYPE "public"."address_mappings_provider_enum" AS ENUM('ghn', 'ghtk', 'viettel_post', 'misa')`);
        await queryRunner.query(`CREATE TABLE "address_mappings" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "address_type" "public"."address_mappings_address_type_enum" NOT NULL, "internal_id" uuid NOT NULL, "provider" "public"."address_mappings_provider_enum" NOT NULL, "provider_address_id" character varying(255) NOT NULL, "provider_address_name" character varying(255), "metadata" json, CONSTRAINT "PK_516fec666dbb25561cecaff9d46" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_address_mappings_provider_address" ON "address_mappings" ("provider", "provider_address_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_address_mappings_type_internal_provider" ON "address_mappings" ("address_type", "internal_id", "provider") `);
        await queryRunner.query(`ALTER TABLE "integration_configs" DROP COLUMN "description"`);
        await queryRunner.query(`ALTER TABLE "integration_configs" DROP COLUMN "metadata"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "integration_configs" DROP COLUMN "config"`);
        await queryRunner.query(`ALTER TABLE "integration_configs" ADD "config" jsonb NOT NULL`);
        await queryRunner.query(`ALTER TABLE "districts" ADD CONSTRAINT "FK_9d451638507b11822dc411a2dfe" FOREIGN KEY ("province_id") REFERENCES "provinces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wards" ADD CONSTRAINT "FK_3d1ef92876a28d10ac2d3fe766b" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "wards" DROP CONSTRAINT "FK_3d1ef92876a28d10ac2d3fe766b"`);
        await queryRunner.query(`ALTER TABLE "districts" DROP CONSTRAINT "FK_9d451638507b11822dc411a2dfe"`);
        await queryRunner.query(`ALTER TABLE "integration_configs" DROP COLUMN "config"`);
        await queryRunner.query(`ALTER TABLE "integration_configs" ADD "config" json NOT NULL`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "integration_configs" ADD "metadata" json`);
        await queryRunner.query(`ALTER TABLE "integration_configs" ADD "description" text`);
        await queryRunner.query(`DROP INDEX "public"."idx_address_mappings_type_internal_provider"`);
        await queryRunner.query(`DROP INDEX "public"."idx_address_mappings_provider_address"`);
        await queryRunner.query(`DROP TABLE "address_mappings"`);
        await queryRunner.query(`DROP TYPE "public"."address_mappings_provider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."address_mappings_address_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."idx_wards_code_unique"`);
        await queryRunner.query(`DROP INDEX "public"."idx_wards_district"`);
        await queryRunner.query(`DROP TABLE "wards"`);
        await queryRunner.query(`DROP INDEX "public"."idx_districts_code_unique"`);
        await queryRunner.query(`DROP INDEX "public"."idx_districts_province"`);
        await queryRunner.query(`DROP TABLE "districts"`);
        await queryRunner.query(`DROP INDEX "public"."idx_provinces_code_unique"`);
        await queryRunner.query(`DROP TABLE "provinces"`);
    }

}
