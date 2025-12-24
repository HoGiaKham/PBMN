import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSPXProvider1765302196562 implements MigrationInterface {
    name = 'AddSPXProvider1765302196562'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TYPE "public"."order_shipments_shipping_provider_enum" RENAME TO "order_shipments_shipping_provider_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipments_shipping_provider_enum" AS ENUM('ghn', 'ghtk', 'spx', 'viettel_post')`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "shipping_provider" TYPE "public"."order_shipments_shipping_provider_enum" USING "shipping_provider"::"text"::"public"."order_shipments_shipping_provider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."order_shipments_shipping_provider_enum_old"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cff260602659756d482f196e03"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f2f594ecc5a1785adf83f40d85"`);
        await queryRunner.query(`ALTER TYPE "public"."integration_configs_provider_enum" RENAME TO "integration_configs_provider_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."integration_configs_provider_enum" AS ENUM('ghn', 'ghtk', 'viettel_post', 'spx', 'misa')`);
        await queryRunner.query(`ALTER TABLE "integration_configs" ALTER COLUMN "provider" TYPE "public"."integration_configs_provider_enum" USING "provider"::"text"::"public"."integration_configs_provider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."integration_configs_provider_enum_old"`);
        await queryRunner.query(`DROP INDEX "public"."idx_address_mappings_provider_type_address_internal"`);
        await queryRunner.query(`DROP INDEX "public"."idx_address_mappings_provider_address"`);
        await queryRunner.query(`DROP INDEX "public"."idx_address_mappings_type_internal_provider"`);
        await queryRunner.query(`ALTER TYPE "public"."address_mappings_provider_enum" RENAME TO "address_mappings_provider_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."address_mappings_provider_enum" AS ENUM('ghn', 'ghtk', 'viettel_post', 'spx', 'misa')`);
        await queryRunner.query(`ALTER TABLE "address_mappings" ALTER COLUMN "provider" TYPE "public"."address_mappings_provider_enum" USING "provider"::"text"::"public"."address_mappings_provider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."address_mappings_provider_enum_old"`);
        await queryRunner.query(`CREATE INDEX "IDX_cff260602659756d482f196e03" ON "integration_configs" ("provider", "name") `);
        await queryRunner.query(`CREATE INDEX "IDX_f2f594ecc5a1785adf83f40d85" ON "integration_configs" ("provider", "is_active") `);
        await queryRunner.query(`CREATE INDEX "idx_address_mappings_provider_address" ON "address_mappings" ("provider", "provider_address_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_address_mappings_provider_type_address_internal" ON "address_mappings" ("provider", "address_type", "provider_address_id", "internal_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_address_mappings_type_internal_provider" ON "address_mappings" ("address_type", "internal_id", "provider") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_address_mappings_type_internal_provider"`);
        await queryRunner.query(`DROP INDEX "public"."idx_address_mappings_provider_type_address_internal"`);
        await queryRunner.query(`DROP INDEX "public"."idx_address_mappings_provider_address"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f2f594ecc5a1785adf83f40d85"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cff260602659756d482f196e03"`);
        await queryRunner.query(`CREATE TYPE "public"."address_mappings_provider_enum_old" AS ENUM('ghn', 'ghtk', 'viettel_post', 'misa')`);
        await queryRunner.query(`ALTER TABLE "address_mappings" ALTER COLUMN "provider" TYPE "public"."address_mappings_provider_enum_old" USING "provider"::"text"::"public"."address_mappings_provider_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."address_mappings_provider_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."address_mappings_provider_enum_old" RENAME TO "address_mappings_provider_enum"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_address_mappings_type_internal_provider" ON "address_mappings" ("address_type", "internal_id", "provider") `);
        await queryRunner.query(`CREATE INDEX "idx_address_mappings_provider_address" ON "address_mappings" ("provider", "provider_address_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_address_mappings_provider_type_address_internal" ON "address_mappings" ("address_type", "internal_id", "provider", "provider_address_id") `);
        await queryRunner.query(`CREATE TYPE "public"."integration_configs_provider_enum_old" AS ENUM('ghn', 'ghtk', 'viettel_post', 'misa')`);
        await queryRunner.query(`ALTER TABLE "integration_configs" ALTER COLUMN "provider" TYPE "public"."integration_configs_provider_enum_old" USING "provider"::"text"::"public"."integration_configs_provider_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."integration_configs_provider_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."integration_configs_provider_enum_old" RENAME TO "integration_configs_provider_enum"`);
        await queryRunner.query(`CREATE INDEX "IDX_f2f594ecc5a1785adf83f40d85" ON "integration_configs" ("is_active", "provider") `);
        await queryRunner.query(`CREATE INDEX "IDX_cff260602659756d482f196e03" ON "integration_configs" ("name", "provider") `);
        await queryRunner.query(`CREATE TYPE "public"."order_shipments_shipping_provider_enum_old" AS ENUM('ghn', 'ghtk', 'viettel_post')`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "shipping_provider" TYPE "public"."order_shipments_shipping_provider_enum_old" USING "shipping_provider"::"text"::"public"."order_shipments_shipping_provider_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."order_shipments_shipping_provider_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."order_shipments_shipping_provider_enum_old" RENAME TO "order_shipments_shipping_provider_enum"`);
    }

}
