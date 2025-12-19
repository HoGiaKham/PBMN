import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFieldTelesaleTask1766135970787 implements MigrationInterface {
    name = 'AddFieldTelesaleTask1766135970787'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_1623be22c1554318181178f5dc"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_260a44edda5803d9678780ed80"`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD "is_editable" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`CREATE INDEX "idx_telesales_task_phone_status" ON "telesales_task" ("phone", "status_id") `);
        await queryRunner.query(`CREATE INDEX "idx_telesales_task_status_user" ON "telesales_task" ("status_id", "assigned_user_id") `);
        await queryRunner.query(`ALTER TABLE "ladi_pages" ADD CONSTRAINT "FK_c9e6fee4bfa8a6f1d55171f4bdd" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ladi_pages" DROP CONSTRAINT "FK_c9e6fee4bfa8a6f1d55171f4bdd"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_task_status_user"`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_task_phone_status"`);
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP COLUMN "is_editable"`);
        await queryRunner.query(`CREATE INDEX "IDX_260a44edda5803d9678780ed80" ON "telesales_task" ("phone", "status_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_1623be22c1554318181178f5dc" ON "telesales_task" ("assigned_user_id", "status_id") `);
    }

}
