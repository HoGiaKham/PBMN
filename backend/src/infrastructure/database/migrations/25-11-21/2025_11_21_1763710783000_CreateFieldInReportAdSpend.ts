import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateFieldInReportAdSpend1763710783000 implements MigrationInterface {
    name = "CreateFieldInReportAdSpend1763710783000"

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "report_ad_spend" ADD "messaging" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "report_ad_spend" ADD "initiate_checkout" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "report_ad_spend" ADD "purchase" integer NOT NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "report_ad_spend" DROP COLUMN "purchase"`);
        await queryRunner.query(`ALTER TABLE "report_ad_spend" DROP COLUMN "initiate_checkout"`);
        await queryRunner.query(`ALTER TABLE "report_ad_spend" DROP COLUMN "messaging"`);
    }

}
