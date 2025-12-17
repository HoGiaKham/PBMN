import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1765960325039 implements MigrationInterface {
    name = 'UpdateFieldsChange1765960325039'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "message" ADD "deleted_by" uuid`);
        await queryRunner.query(`ALTER TABLE "message" ADD CONSTRAINT "FK_cc9a6e7d0385364812403491714" FOREIGN KEY ("deleted_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "message" DROP CONSTRAINT "FK_cc9a6e7d0385364812403491714"`);
        await queryRunner.query(`ALTER TABLE "message" DROP COLUMN "deleted_by"`);
    }

}
