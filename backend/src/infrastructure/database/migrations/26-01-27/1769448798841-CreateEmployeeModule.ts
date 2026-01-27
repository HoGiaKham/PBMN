import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateEmployeeModule1769448798841 implements MigrationInterface {
    name = 'CreateEmployeeModule1769448798841'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "employees" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "code" character varying(50) NOT NULL, "full_name" character varying(255) NOT NULL, "email" character varying(255), "phone" character varying(20), "address" text, "created_by" uuid NOT NULL, "is_active" boolean NOT NULL DEFAULT true, "import_metadata" jsonb, CONSTRAINT "UQ_2f88c4dff473076e55ca2568d51" UNIQUE ("code"), CONSTRAINT "PK_b9535a98350d5b26e7eb0c26af4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_employee_phone" ON "employees" ("phone") `);
        await queryRunner.query(`CREATE INDEX "idx_employee_email" ON "employees" ("email") `);
        await queryRunner.query(`CREATE INDEX "idx_employee_code" ON "employees" ("code") `);
        await queryRunner.query(`ALTER TABLE "employees" ADD CONSTRAINT "FK_43d76ca7eecf9373241e2e890fb" FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "employees" DROP CONSTRAINT "FK_43d76ca7eecf9373241e2e890fb"`);
        await queryRunner.query(`DROP INDEX "public"."idx_employee_code"`);
        await queryRunner.query(`DROP INDEX "public"."idx_employee_email"`);
        await queryRunner.query(`DROP INDEX "public"."idx_employee_phone"`);
        await queryRunner.query(`DROP TABLE "employees"`);
    }

}
