import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1766050701553 implements MigrationInterface {
    name = 'UpdateFieldsChange1766050701553'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD "previous_status_id" uuid`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD CONSTRAINT "FK_4e74dcdb07b0d7d0f46e827a6fa" FOREIGN KEY ("previous_status_id") REFERENCES "telesales_task_status"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP CONSTRAINT "FK_4e74dcdb07b0d7d0f46e827a6fa"`);
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP COLUMN "previous_status_id"`);
    }

}
