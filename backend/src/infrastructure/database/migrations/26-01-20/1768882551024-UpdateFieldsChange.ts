import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1768882551024 implements MigrationInterface {
    name = 'UpdateFieldsChange1768882551024'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "telesales_flow_assignment_user_permission" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "flow_id" uuid NOT NULL, "user_id" uuid NOT NULL, "can_manage_orders" boolean NOT NULL DEFAULT false, "created_by" uuid, "updated_by" uuid, CONSTRAINT "PK_0a37cdfd79034b4bbb9181e09d0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_telesales_flow_assignment_user_permission" ON "telesales_flow_assignment_user_permission" ("flow_id", "user_id") `);
        await queryRunner.query(`CREATE TABLE "accounting_vat_invoice_history" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "order_id" uuid NOT NULL, "success" boolean NOT NULL, "message" text, "error_code" character varying(100), "provider" character varying(50), "flow_id" uuid, "template_id" character varying(255), "template_code" character varying(100), "invoice_id" character varying(255), "invoice_number" character varying(100), "invoice_series" character varying(50), "metadata" jsonb, "created_by" uuid, CONSTRAINT "PK_9f8e4a7e38a8adc033e04c80416" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_6a08d42cd2182a92607edeed12" ON "accounting_vat_invoice_history" ("order_id", "created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_f9c16458a4e128ded7531eafd6" ON "accounting_vat_invoice_history" ("success") `);
        await queryRunner.query(`CREATE INDEX "IDX_ed6c2417815583a4ce822affdd" ON "accounting_vat_invoice_history" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_02b2393ebcf36bfeb8501ab7c3" ON "accounting_vat_invoice_history" ("order_id") `);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user" DROP COLUMN "can_manage_orders"`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "cod_amount" numeric(15,2) DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "deposit_amount" numeric(15,2) DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user_permission" ADD CONSTRAINT "FK_70f1a706b2dc1c709371e1edfc3" FOREIGN KEY ("flow_id") REFERENCES "telesales_flow_assignment"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user_permission" ADD CONSTRAINT "FK_33eca7bf57d2b1832032f435dac" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user_permission" ADD CONSTRAINT "FK_4dc4dcacd9f1411b2bffd15fb3e" FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user_permission" ADD CONSTRAINT "FK_91bd735842a72dae304ade3d897" FOREIGN KEY ("updated_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "accounting_vat_invoice_history" ADD CONSTRAINT "FK_02b2393ebcf36bfeb8501ab7c30" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "accounting_vat_invoice_history" ADD CONSTRAINT "FK_e067aa4d11d330a1076b2f1cd0d" FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "accounting_vat_invoice_history" DROP CONSTRAINT "FK_e067aa4d11d330a1076b2f1cd0d"`);
        await queryRunner.query(`ALTER TABLE "accounting_vat_invoice_history" DROP CONSTRAINT "FK_02b2393ebcf36bfeb8501ab7c30"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user_permission" DROP CONSTRAINT "FK_91bd735842a72dae304ade3d897"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user_permission" DROP CONSTRAINT "FK_4dc4dcacd9f1411b2bffd15fb3e"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user_permission" DROP CONSTRAINT "FK_33eca7bf57d2b1832032f435dac"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user_permission" DROP CONSTRAINT "FK_70f1a706b2dc1c709371e1edfc3"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "deposit_amount"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "cod_amount"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_user" ADD "can_manage_orders" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`DROP INDEX "public"."IDX_02b2393ebcf36bfeb8501ab7c3"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ed6c2417815583a4ce822affdd"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f9c16458a4e128ded7531eafd6"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6a08d42cd2182a92607edeed12"`);
        await queryRunner.query(`DROP TABLE "accounting_vat_invoice_history"`);
        await queryRunner.query(`DROP INDEX "public"."uq_telesales_flow_assignment_user_permission"`);
        await queryRunner.query(`DROP TABLE "telesales_flow_assignment_user_permission"`);
    }

}
