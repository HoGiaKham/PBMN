import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1766304624281 implements MigrationInterface {
    name = 'UpdateFieldsChange1766304624281'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TYPE "public"."telesales_task_source_type_enum" RENAME TO "telesales_task_source_type_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."telesales_task_source_type_enum" AS ENUM('facebook_page', 'facebook_post', 'ladi_page', 'hotline')`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "source_type" TYPE "public"."telesales_task_source_type_enum" USING "source_type"::"text"::"public"."telesales_task_source_type_enum"`);
        await queryRunner.query(`DROP TYPE "public"."telesales_task_source_type_enum_old"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."telesales_task_source_type_enum_old" AS ENUM('facebook_page', 'facebook_ads', 'facebook_post', 'ladi_page')`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "source_type" TYPE "public"."telesales_task_source_type_enum_old" USING "source_type"::"text"::"public"."telesales_task_source_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."telesales_task_source_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."telesales_task_source_type_enum_old" RENAME TO "telesales_task_source_type_enum"`);
    }

}
