import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1766225083718 implements MigrationInterface {
    name = 'UpdateFieldsChange1766225083718'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."telesales_flow_data_type_enum" AS ENUM('hotline')`);
        await queryRunner.query(`CREATE TABLE "telesales_flow_data" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "user_id" uuid NOT NULL, "name" character varying, "metadata" jsonb, "flow_id" uuid, "type" "public"."telesales_flow_data_type_enum" NOT NULL DEFAULT 'hotline', "is_active" boolean NOT NULL DEFAULT false, "approved" boolean NOT NULL DEFAULT false, "need_approve" boolean NOT NULL DEFAULT false, "approve_date" TIMESTAMP WITH TIME ZONE, "approved_by" uuid, CONSTRAINT "PK_d4e85a230aa9af2e1a073c7ab17" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_telesales_flow_data_approved_by" ON "telesales_flow_data" ("approved_by") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_flow_data_created_at" ON "telesales_flow_data" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_flow_data_type" ON "telesales_flow_data" ("type") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_flow_data_need_approve" ON "telesales_flow_data" ("need_approve") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_flow_data_approved" ON "telesales_flow_data" ("approved") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_flow_data_is_active" ON "telesales_flow_data" ("is_active") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_flow_data_flow_id" ON "telesales_flow_data" ("flow_id") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_flow_data_user_id" ON "telesales_flow_data" ("user_id") `);
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" ADD CONSTRAINT "FK_faa86a4d9460b0ca73e6d0c5c2b" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_flow_data" DROP CONSTRAINT "FK_faa86a4d9460b0ca73e6d0c5c2b"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_flow_data_user_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_flow_data_flow_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_flow_data_is_active"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_flow_data_approved"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_flow_data_need_approve"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_flow_data_type"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_flow_data_created_at"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_flow_data_approved_by"`);
        await queryRunner.query(`DROP TABLE "telesales_flow_data"`);
        await queryRunner.query(`DROP TYPE "public"."telesales_flow_data_type_enum"`);
    }

}
