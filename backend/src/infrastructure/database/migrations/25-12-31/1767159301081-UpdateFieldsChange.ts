import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1767159301081 implements MigrationInterface {
    name = 'UpdateFieldsChange1767159301081'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" ADD "internal_notes" jsonb DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "is_urgent" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD CONSTRAINT "FK_f619c62cda82136cb34094539a3" FOREIGN KEY ("group_user_id") REFERENCES "user_group"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP CONSTRAINT "FK_f619c62cda82136cb34094539a3"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "is_urgent"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "internal_notes"`);
    }

}
