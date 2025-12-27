import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateFielsChange1765533099045 implements MigrationInterface {
    name = 'UpdateFielsChange1765533099045';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // ✅ Update data cũ trước (NULL → DEMO)
        await queryRunner.query(`
            UPDATE "telesales_flow_assignment"
            SET "source_code" = 'DEMO'
            WHERE "source_code" IS NULL
        `);

        // Drop column cũ
        await queryRunner.query(`
            ALTER TABLE "telesales_flow_assignment"
            DROP COLUMN "account_id"
        `);

        // Add column mới
        await queryRunner.query(`
            ALTER TABLE "orders"
            ADD "source_order_code" character varying(100)
        `);

        // Set NOT NULL sau khi data đã sạch
        await queryRunner.query(`
            ALTER TABLE "telesales_flow_assignment"
            ALTER COLUMN "source_code" SET NOT NULL
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "telesales_flow_assignment"
            ALTER COLUMN "source_code" DROP NOT NULL
        `);

        await queryRunner.query(`
            ALTER TABLE "orders"
            DROP COLUMN "source_order_code"
        `);

        await queryRunner.query(`
            ALTER TABLE "telesales_flow_assignment"
            ADD "account_id" uuid
        `);
    }
}
