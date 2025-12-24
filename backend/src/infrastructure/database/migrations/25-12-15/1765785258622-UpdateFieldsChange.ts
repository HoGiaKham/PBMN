import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1765785258622 implements MigrationInterface {
    name = 'UpdateFieldsChange1765785258622'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" ADD "conversion_metadata" jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "conversion_metadata"`);
    }

}
