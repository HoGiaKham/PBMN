import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1765468534050 implements MigrationInterface {
    name = 'UpdateFieldsChange1765468534050'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ADD "source_code" character varying(100)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" DROP COLUMN "source_code"`);
    }

}
