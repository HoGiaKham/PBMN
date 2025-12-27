import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsTask1766860600955 implements MigrationInterface {
    name = 'UpdateFieldsTask1766860600955'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" ADD "is_old_customer" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "assigned_user_id" uuid`);
        await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_35bb5599fad1d453816f6b3edac" FOREIGN KEY ("assigned_user_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_35bb5599fad1d453816f6b3edac"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "assigned_user_id"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "is_old_customer"`);
    }

}
