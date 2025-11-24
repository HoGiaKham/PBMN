import { MigrationInterface, QueryRunner } from "typeorm";

export class NullableAssingedUserInTelesaleTask1763805168000 implements MigrationInterface {
    name = "NullableAssingedUserInTelesaleTask1763805168000"

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP CONSTRAINT "FK_87fe54c3157eda5d11ba0211a0d"`);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1623be22c1554318181178f5dc"`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "assigned_user_id" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`CREATE INDEX "IDX_1623be22c1554318181178f5dc" ON "telesales_task" ("status_id", "assigned_user_id") `);
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD CONSTRAINT "FK_87fe54c3157eda5d11ba0211a0d" FOREIGN KEY ("assigned_user_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_task" DROP CONSTRAINT "FK_87fe54c3157eda5d11ba0211a0d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1623be22c1554318181178f5dc"`);
        await queryRunner.query(`ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_flow_assignment" ALTER COLUMN "assigned_user_ids" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "assigned_user_id" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`CREATE INDEX "IDX_1623be22c1554318181178f5dc" ON "telesales_task" ("assigned_user_id", "status_id") `);
        await queryRunner.query(`ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "telesales_task" ADD CONSTRAINT "FK_87fe54c3157eda5d11ba0211a0d" FOREIGN KEY ("assigned_user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
