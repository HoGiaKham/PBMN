import { MigrationInterface, QueryRunner } from "typeorm";

export class AddLastShipmentToOrder1764781593012 implements MigrationInterface {
    name = 'AddLastShipmentToOrder1764781593012'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" ADD "last_shipment_id" uuid`);
        await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_3e14270776f0fa4277e06b60dcc" FOREIGN KEY ("last_shipment_id") REFERENCES "order_shipments"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_3e14270776f0fa4277e06b60dcc"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "last_shipment_id"`);
    }

}
