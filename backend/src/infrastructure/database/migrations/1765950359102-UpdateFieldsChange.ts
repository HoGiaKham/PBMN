import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1765950359102 implements MigrationInterface {
    name = 'UpdateFieldsChange1765950359102'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "message" ADD "can_reply" boolean NOT NULL DEFAULT true`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "message" DROP COLUMN "can_reply"`);
    }

}
