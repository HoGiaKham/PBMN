import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldChanges1765089817571 implements MigrationInterface {
    name = 'UpdateFieldChanges1765089817571'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "need_check" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "need_check" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "tracking_number" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_shipments" ALTER COLUMN "tracking_number" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "need_check"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "need_check"`);
    }

}
