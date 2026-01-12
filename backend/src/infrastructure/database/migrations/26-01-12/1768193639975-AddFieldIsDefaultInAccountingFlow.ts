import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFieldIsDefaultInAccountingFlow1768193639975 implements MigrationInterface {
    name = 'AddFieldIsDefaultInAccountingFlow1768193639975'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" ADD "is_default" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" DROP CONSTRAINT "FK_18a2df4fe48ee8ab82a00e7a20c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_234eafdfc94ff46df8f9b5ea30"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dc76c76ecb79a0a8e2ea35f7ad"`);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" ALTER COLUMN "source_type" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" ALTER COLUMN "source_provider" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" ALTER COLUMN "source_config_id" DROP NOT NULL`);
        await queryRunner.query(`CREATE INDEX "IDX_234eafdfc94ff46df8f9b5ea30" ON "accounting_integration_flows" ("source_provider", "target_provider") `);
        await queryRunner.query(`CREATE INDEX "IDX_dc76c76ecb79a0a8e2ea35f7ad" ON "accounting_integration_flows" ("source_config_id", "is_active") `);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" ADD CONSTRAINT "FK_18a2df4fe48ee8ab82a00e7a20c" FOREIGN KEY ("source_config_id") REFERENCES "integration_configs"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" DROP CONSTRAINT "FK_18a2df4fe48ee8ab82a00e7a20c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dc76c76ecb79a0a8e2ea35f7ad"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_234eafdfc94ff46df8f9b5ea30"`);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" ALTER COLUMN "source_config_id" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" ALTER COLUMN "source_provider" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" ALTER COLUMN "source_type" SET NOT NULL`);
        await queryRunner.query(`CREATE INDEX "IDX_dc76c76ecb79a0a8e2ea35f7ad" ON "accounting_integration_flows" ("is_active", "source_config_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_234eafdfc94ff46df8f9b5ea30" ON "accounting_integration_flows" ("source_provider", "target_provider") `);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" ADD CONSTRAINT "FK_18a2df4fe48ee8ab82a00e7a20c" FOREIGN KEY ("source_config_id") REFERENCES "integration_configs"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "accounting_integration_flows" DROP COLUMN "is_default"`);
    }

}
