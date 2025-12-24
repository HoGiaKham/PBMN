import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateProductInTelesalesFlow1763955842069 implements MigrationInterface {
    name = 'CreateProductInTelesalesFlow1763955842069'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "telesales_flow_assignment_product" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "flow_id" uuid NOT NULL, "product_id" uuid NOT NULL, CONSTRAINT "PK_f3b1832f902eed80f0d1060de43" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_telesales_flow_assignment_product_unique" ON "telesales_flow_assignment_product" ("flow_id", "product_id") `);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_product" ADD CONSTRAINT "FK_6e46df3b986f2d6952e6af9921d" FOREIGN KEY ("flow_id") REFERENCES "telesales_flow_assignment"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_product" ADD CONSTRAINT "FK_cba8ac496e0e52702aa986cfe46" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_product" DROP CONSTRAINT "FK_cba8ac496e0e52702aa986cfe46"`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment_product" DROP CONSTRAINT "FK_6e46df3b986f2d6952e6af9921d"`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`DROP INDEX "public"."IDX_telesales_flow_assignment_product_unique"`);
        await queryRunner.query(`DROP TABLE "telesales_flow_assignment_product"`);
    }

}
