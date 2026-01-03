import { MigrationInterface, QueryRunner } from "typeorm";

export class FixRoundRobinToLRA1767369030474 implements MigrationInterface {
    name = 'FixRoundRobinToLRA1767369030474'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "telesales_round_robin_user_assignment" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "key" character varying(100) NOT NULL, "user_id" uuid NOT NULL, "last_assigned_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_5608eb6b6ad8c1e0da691d29494" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_telesales_round_robin_user_assignment_key_user" ON "telesales_round_robin_user_assignment" ("key", "user_id") `);
        await queryRunner.query(`ALTER TABLE "telesales_round_robin_state" DROP COLUMN "last_user_id"`);
        await queryRunner.query(`ALTER TABLE "telesales_round_robin_state" DROP COLUMN "last_index"`);
        await queryRunner.query(`ALTER TABLE "telesales_round_robin_state" DROP COLUMN "last_updated_at"`);
        await queryRunner.query(`ALTER TABLE "order_shipments" ADD "cod_amount" numeric(15,2)`);
        await queryRunner.query(`ALTER TABLE "telesales_round_robin_state" DROP CONSTRAINT "UQ_9bda0d3139a63bab4ed2cc03227"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "telesales_round_robin_state" ADD CONSTRAINT "UQ_9bda0d3139a63bab4ed2cc03227" UNIQUE ("key")`);
        await queryRunner.query(`ALTER TABLE "order_shipments" DROP COLUMN "cod_amount"`);
        await queryRunner.query(`ALTER TABLE "telesales_round_robin_state" ADD "last_updated_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "telesales_round_robin_state" ADD "last_index" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "telesales_round_robin_state" ADD "last_user_id" uuid`);
        await queryRunner.query(`DROP INDEX "public"."idx_telesales_round_robin_user_assignment_key_user"`);
        await queryRunner.query(`DROP TABLE "telesales_round_robin_user_assignment"`);
    }

}
