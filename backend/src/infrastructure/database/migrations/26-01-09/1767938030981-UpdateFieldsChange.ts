import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1767938030981 implements MigrationInterface {
    name = 'UpdateFieldsChange1767938030981'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."accounting_vat_invoices_provider_enum" AS ENUM('MISA', 'MEINVOICE', 'VNPT', 'OTHER')`);
        await queryRunner.query(`CREATE TYPE "public"."accounting_vat_invoices_status_enum" AS ENUM('ISSUED', 'ADJUSTED', 'REPLACED', 'CANCELED')`);
        await queryRunner.query(`CREATE TABLE "accounting_vat_invoices" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "order_id" uuid NOT NULL, "provider" "public"."accounting_vat_invoices_provider_enum" NOT NULL, "invoice_id" character varying, "invoice_number" character varying NOT NULL, "invoice_series" character varying NOT NULL, "lookup_code" character varying, "issue_date" TIMESTAMP WITH TIME ZONE NOT NULL, "tax_authority_code" character varying, "status" "public"."accounting_vat_invoices_status_enum" NOT NULL DEFAULT 'ISSUED', "replaced_invoice_id" uuid, "raw_payload" jsonb, CONSTRAINT "PK_118cf4071e1fb5f842999e62df8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_946af3dc5463df75dea37c94ad" ON "accounting_vat_invoices" ("order_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_722f7cfec8adcb2febfc51b986" ON "accounting_vat_invoices" ("issue_date") `);
        await queryRunner.query(`CREATE INDEX "IDX_18b034d52f6c044450297553fe" ON "accounting_vat_invoices" ("lookup_code") `);
        await queryRunner.query(`CREATE INDEX "IDX_91fd81464444bcdd9ed4b28847" ON "accounting_vat_invoices" ("invoice_number", "invoice_series") `);
        await queryRunner.query(`CREATE TYPE "public"."accounting_integration_flows_source_type_enum" AS ENUM('shipping', 'accounting')`);
        await queryRunner.query(`CREATE TYPE "public"."accounting_integration_flows_source_provider_enum" AS ENUM('ghn', 'ghtk', 'viettel_post', 'spx', 'misa')`);
        await queryRunner.query(`CREATE TYPE "public"."accounting_integration_flows_target_type_enum" AS ENUM('shipping', 'accounting')`);
        await queryRunner.query(`CREATE TYPE "public"."accounting_integration_flows_target_provider_enum" AS ENUM('ghn', 'ghtk', 'viettel_post', 'spx', 'misa')`);
        await queryRunner.query(`CREATE TABLE "accounting_integration_flows" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "source_type" "public"."accounting_integration_flows_source_type_enum" NOT NULL, "source_provider" "public"."accounting_integration_flows_source_provider_enum" NOT NULL, "source_config_id" uuid NOT NULL, "target_type" "public"."accounting_integration_flows_target_type_enum" NOT NULL, "target_provider" "public"."accounting_integration_flows_target_provider_enum" NOT NULL, "target_config_id" uuid NOT NULL, "is_active" boolean NOT NULL DEFAULT true, "metadata" jsonb, CONSTRAINT "PK_3eb6f3ad87d326fa92cc306c2d9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_234eafdfc94ff46df8f9b5ea30" ON "accounting_integration_flows" ("source_provider", "target_provider") `);
        await queryRunner.query(`CREATE INDEX "IDX_cada863fa857b378b0cc0e925f" ON "accounting_integration_flows" ("target_config_id", "is_active") `);
        await queryRunner.query(`CREATE INDEX "IDX_dc76c76ecb79a0a8e2ea35f7ad" ON "accounting_integration_flows" ("source_config_id", "is_active") `);
        await queryRunner.query(`ALTER TABLE "accounting_vat_invoices" ADD CONSTRAINT "FK_946af3dc5463df75dea37c94ad5" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "accounting_vat_invoices" ADD CONSTRAINT "FK_0547bf239a70c9e2093f313d7c8" FOREIGN KEY ("replaced_invoice_id") REFERENCES "accounting_vat_invoices"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" ADD CONSTRAINT "FK_18a2df4fe48ee8ab82a00e7a20c" FOREIGN KEY ("source_config_id") REFERENCES "integration_configs"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" ADD CONSTRAINT "FK_f9c547b29da2ea15da1af473a36" FOREIGN KEY ("target_config_id") REFERENCES "integration_configs"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" DROP CONSTRAINT "FK_f9c547b29da2ea15da1af473a36"`);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" DROP CONSTRAINT "FK_18a2df4fe48ee8ab82a00e7a20c"`);
        await queryRunner.query(`ALTER TABLE "accounting_vat_invoices" DROP CONSTRAINT "FK_0547bf239a70c9e2093f313d7c8"`);
        await queryRunner.query(`ALTER TABLE "accounting_vat_invoices" DROP CONSTRAINT "FK_946af3dc5463df75dea37c94ad5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dc76c76ecb79a0a8e2ea35f7ad"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cada863fa857b378b0cc0e925f"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_234eafdfc94ff46df8f9b5ea30"`);
        await queryRunner.query(`DROP TABLE "accounting_integration_flows"`);
        await queryRunner.query(`DROP TYPE "public"."accounting_integration_flows_target_provider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."accounting_integration_flows_target_type_enum"`);
        await queryRunner.query(`DROP TYPE "public"."accounting_integration_flows_source_provider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."accounting_integration_flows_source_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_91fd81464444bcdd9ed4b28847"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_18b034d52f6c044450297553fe"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_722f7cfec8adcb2febfc51b986"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_946af3dc5463df75dea37c94ad"`);
        await queryRunner.query(`DROP TABLE "accounting_vat_invoices"`);
        await queryRunner.query(`DROP TYPE "public"."accounting_vat_invoices_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."accounting_vat_invoices_provider_enum"`);
    }

}
