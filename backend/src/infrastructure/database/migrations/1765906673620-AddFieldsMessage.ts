import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFieldsMessage1765906673620 implements MigrationInterface {
    name = 'AddFieldsMessage1765906673620'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "ladi_pages" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "link" text NOT NULL, "name" character varying, "description" text, "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_6e876840c271b4d61ef45e8a75b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "message" ADD "is_hide" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "message" ADD "is_deleted" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "message" DROP COLUMN "is_deleted"`);
        await queryRunner.query(`ALTER TABLE "message" DROP COLUMN "is_hide"`);
        await queryRunner.query(`DROP TABLE "ladi_pages"`);
    }

}
