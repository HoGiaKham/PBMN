import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1765124910407 implements MigrationInterface {
    name = 'UpdateFieldsChange1765124910407'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "status_timeline"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "status_timeline"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "customer" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "pick" SET NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "pick" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "customer" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "status_timeline" jsonb`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "status_timeline" jsonb`);
    }

}
