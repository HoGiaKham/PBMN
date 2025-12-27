import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1765458089521 implements MigrationInterface {
    name = 'UpdateFieldsChange1765458089521'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."order_history_source_enum" AS ENUM('internal', 'system', 'webhook')`);
        await queryRunner.query(`CREATE TABLE "order_history" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "order_id" uuid NOT NULL, "action" character varying(100) NOT NULL, "old_status" character varying(50), "new_status" character varying(50), "description" text, "changes" json, "source" "public"."order_history_source_enum", "changed_by" uuid, CONSTRAINT "PK_cc71513680d03ecb01b96655b0c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ca47a77ef65edc93c4d0c0b4d2" ON "order_history" ("action") `);
        await queryRunner.query(`CREATE INDEX "IDX_c20d95408666a6d3dec00364ff" ON "order_history" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_3e8ecdec907bbf6d4cceb3ab2a" ON "order_history" ("order_id") `);
        await queryRunner.query(`ALTER TABLE "order_shipment_history" DROP COLUMN "ip_address"`);
        await queryRunner.query(`ALTER TABLE "order_shipment_history" DROP COLUMN "user_agent"`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "deleted_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "deleted_by" uuid`);
        await queryRunner.query(`ALTER TABLE "order_shipment_history" DROP COLUMN "source"`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipment_history_source_enum" AS ENUM('internal', 'system', 'webhook')`);
        await queryRunner.query(`ALTER TABLE "order_shipment_history" ADD "source" "public"."order_shipment_history_source_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."order_shipments_shipping_provider_enum" RENAME TO "order_shipments_shipping_provider_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipments_shipping_provider_enum" AS ENUM('internal', 'ghn', 'ghtk', 'spx', 'viettel_post')`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "shipping_provider" TYPE "public"."order_shipments_shipping_provider_enum" USING "shipping_provider"::"text"::"public"."order_shipments_shipping_provider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."order_shipments_shipping_provider_enum_old"`);
        await queryRunner.query(`ALTER TABLE "order_history" ADD CONSTRAINT "FK_3e8ecdec907bbf6d4cceb3ab2a4" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_572f66f6bf7c808267421bf36c0" FOREIGN KEY ("deleted_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_572f66f6bf7c808267421bf36c0"`);
        await queryRunner.query(`ALTER TABLE "order_history" DROP CONSTRAINT "FK_3e8ecdec907bbf6d4cceb3ab2a4"`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipments_shipping_provider_enum_old" AS ENUM('ghn', 'ghtk', 'spx', 'viettel_post')`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "shipping_provider" TYPE "public"."order_shipments_shipping_provider_enum_old" USING "shipping_provider"::"text"::"public"."order_shipments_shipping_provider_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."order_shipments_shipping_provider_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."order_shipments_shipping_provider_enum_old" RENAME TO "order_shipments_shipping_provider_enum"`);
        await queryRunner.query(`ALTER TABLE "order_shipment_history" DROP COLUMN "source"`);
        await queryRunner.query(`DROP TYPE "public"."order_shipment_history_source_enum"`);
        await queryRunner.query(`ALTER TABLE "order_shipment_history" ADD "source" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "deleted_by"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "order_shipment_history" ADD "user_agent" text`);
        await queryRunner.query(`ALTER TABLE "order_shipment_history" ADD "ip_address" character varying(50)`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3e8ecdec907bbf6d4cceb3ab2a"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c20d95408666a6d3dec00364ff"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ca47a77ef65edc93c4d0c0b4d2"`);
        await queryRunner.query(`DROP TABLE "order_history"`);
        await queryRunner.query(`DROP TYPE "public"."order_history_source_enum"`);
    }

}
