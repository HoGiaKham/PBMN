import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1769513924942 implements MigrationInterface {
    name = 'UpdateFieldsChange1769513924942'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."employee_flow_commissions_commission_type_enum" AS ENUM('total_orders', 'percentage')`);
        await queryRunner.query(`CREATE TABLE "employee_flow_commissions" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "employee_id" uuid NOT NULL, "flow_id" uuid NOT NULL, "commission_type" "public"."employee_flow_commissions_commission_type_enum" NOT NULL DEFAULT 'percentage', "commission_value" numeric(10,2) NOT NULL, "kpi_config" jsonb, "is_active" boolean NOT NULL DEFAULT true, "created_by" uuid NOT NULL, "notes" text, CONSTRAINT "uq_employee_flow" UNIQUE ("employee_id", "flow_id"), CONSTRAINT "PK_7ffb682971ddd3cb205a0dfd5a1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_employee_flow_flow" ON "employee_flow_commissions" ("flow_id") `);
        await queryRunner.query(`CREATE INDEX "idx_employee_flow_employee" ON "employee_flow_commissions" ("employee_id") `);
        await queryRunner.query(`ALTER TABLE "orders" ADD "confirmed_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "completed_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD "assigned_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ca47a77ef65edc93c4d0c0b4d2"`);
        await queryRunner.query(`ALTER TABLE "order_history" DROP COLUMN "action"`);
        await queryRunner.query(`CREATE TYPE "public"."order_history_action_enum" AS ENUM('created', 'updated', 'status_changed', 'cancelled')`);
        await queryRunner.query(`ALTER TABLE "order_history" ADD "action" "public"."order_history_action_enum" NOT NULL`);
        await queryRunner.query(`ALTER TYPE "public"."order_history_source_enum" RENAME TO "order_history_source_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."order_history_source_enum" AS ENUM('internal', 'webhook')`);
        await queryRunner.query(`ALTER TABLE "order_history" ALTER COLUMN "source" TYPE "public"."order_history_source_enum" USING "source"::"text"::"public"."order_history_source_enum"`);
        await queryRunner.query(`DROP TYPE "public"."order_history_source_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."order_shipment_history_source_enum" RENAME TO "order_shipment_history_source_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipment_history_source_enum" AS ENUM('internal', 'webhook')`);
        await queryRunner.query(`ALTER TABLE "order_shipment_history" ALTER COLUMN "source" TYPE "public"."order_shipment_history_source_enum" USING "source"::"text"::"public"."order_shipment_history_source_enum"`);
        await queryRunner.query(`DROP TYPE "public"."order_shipment_history_source_enum_old"`);
        await queryRunner.query(`CREATE INDEX "IDX_ca47a77ef65edc93c4d0c0b4d2" ON "order_history" ("action") `);
        await queryRunner.query(`CREATE INDEX "idx_orders_created_at_desc" ON "orders" ("created_at") `);
        await queryRunner.query(`ALTER TABLE "order_history" ADD CONSTRAINT "FK_83ec9c6d0a7ee2105f6d781713c" FOREIGN KEY ("changed_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "employee_flow_commissions" ADD CONSTRAINT "FK_265556b4303328cb7dd10c271df" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "employee_flow_commissions" ADD CONSTRAINT "FK_86816b62cb10519b6b7a3954868" FOREIGN KEY ("flow_id") REFERENCES "telesales_flow_assignment"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "employee_flow_commissions" DROP CONSTRAINT "FK_86816b62cb10519b6b7a3954868"`);
        await queryRunner.query(`ALTER TABLE "employee_flow_commissions" DROP CONSTRAINT "FK_265556b4303328cb7dd10c271df"`);
        await queryRunner.query(`ALTER TABLE "order_history" DROP CONSTRAINT "FK_83ec9c6d0a7ee2105f6d781713c"`);
        await queryRunner.query(`DROP INDEX "public"."idx_orders_created_at_desc"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ca47a77ef65edc93c4d0c0b4d2"`);
        await queryRunner.query(`CREATE TYPE "public"."order_shipment_history_source_enum_old" AS ENUM('internal', 'system', 'webhook')`);
        await queryRunner.query(`ALTER TABLE "order_shipment_history" ALTER COLUMN "source" TYPE "public"."order_shipment_history_source_enum_old" USING "source"::"text"::"public"."order_shipment_history_source_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."order_shipment_history_source_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."order_shipment_history_source_enum_old" RENAME TO "order_shipment_history_source_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."order_history_source_enum_old" AS ENUM('internal', 'system', 'webhook')`);
        await queryRunner.query(`ALTER TABLE "order_history" ALTER COLUMN "source" TYPE "public"."order_history_source_enum_old" USING "source"::"text"::"public"."order_history_source_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."order_history_source_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."order_history_source_enum_old" RENAME TO "order_history_source_enum"`);
        await queryRunner.query(`ALTER TABLE "order_history" DROP COLUMN "action"`);
        await queryRunner.query(`DROP TYPE "public"."order_history_action_enum"`);
        await queryRunner.query(`ALTER TABLE "order_history" ADD "action" character varying(100) NOT NULL`);
        await queryRunner.query(`CREATE INDEX "IDX_ca47a77ef65edc93c4d0c0b4d2" ON "order_history" ("action") `);
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP COLUMN "assigned_at"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "completed_at"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "confirmed_at"`);
        await queryRunner.query(`DROP INDEX "public"."idx_employee_flow_employee"`);
        await queryRunner.query(`DROP INDEX "public"."idx_employee_flow_flow"`);
        await queryRunner.query(`DROP TABLE "employee_flow_commissions"`);
        await queryRunner.query(`DROP TYPE "public"."employee_flow_commissions_commission_type_enum"`);
    }

}
