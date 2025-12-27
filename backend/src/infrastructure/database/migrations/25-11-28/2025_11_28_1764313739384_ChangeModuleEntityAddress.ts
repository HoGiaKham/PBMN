import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Rename existing address tables to the new prefixed naming convention.
 * Using ALTER TABLE ensures we keep all existing data intact.
 */
export class ChangeModuleEntityAddress1764313739384 implements MigrationInterface {
  name = "ChangeModuleEntityAddress1764313739384";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "provinces" RENAME TO "address_provinces"`);
    await queryRunner.query(`ALTER TABLE "districts" RENAME TO "address_districts"`);
    await queryRunner.query(`ALTER TABLE "wards" RENAME TO "address_wards"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "address_wards" RENAME TO "wards"`);
    await queryRunner.query(`ALTER TABLE "address_districts" RENAME TO "districts"`);
    await queryRunner.query(`ALTER TABLE "address_provinces" RENAME TO "provinces"`);
  }
}

