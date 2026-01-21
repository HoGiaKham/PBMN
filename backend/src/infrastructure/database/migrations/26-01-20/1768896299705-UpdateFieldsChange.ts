import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1768896299705 implements MigrationInterface {
    name = 'UpdateFieldsChange1768896299705'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "deposit_amount"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" ADD "deposit_amount" numeric(15,2) DEFAULT '0'`);
    }

}
