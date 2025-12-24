import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1765732596814 implements MigrationInterface {
    name = 'UpdateFieldsChange1765732596814'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "printed_at" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "printed_at"`);
    }

}
