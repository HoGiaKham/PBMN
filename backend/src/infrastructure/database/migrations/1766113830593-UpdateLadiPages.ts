import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateLadiPages1766113830593 implements MigrationInterface {
    name = 'UpdateLadiPages1766113830593'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ladi_pages" ADD "user_id" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "ladi_pages" ADD "approved_by" uuid`);
        await queryRunner.query(`CREATE INDEX "idx_ladi_pages_approved_by" ON "ladi_pages" ("approved_by") `);
        await queryRunner.query(`CREATE INDEX "idx_ladi_pages_user_id" ON "ladi_pages" ("user_id") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_ladi_pages_user_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_ladi_pages_approved_by"`);
        await queryRunner.query(`ALTER TABLE "ladi_pages" DROP COLUMN "approved_by"`);
        await queryRunner.query(`ALTER TABLE "ladi_pages" DROP COLUMN "user_id"`);
    }

}
