import { MigrationInterface, QueryRunner } from "typeorm";

export class ProductModule1766516908425 implements MigrationInterface {
    name = 'ProductModule1766516908425'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "product_attribute_value" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "attribute_id" uuid NOT NULL, "value" character varying(128) NOT NULL, "sort_order" integer NOT NULL DEFAULT '0', "version" integer NOT NULL DEFAULT '1', "is_archived" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_b95764a58737e9768a0a79ff1a6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_attribute_value_attribute_value" ON "product_attribute_value" ("attribute_id", "value") `);
        await queryRunner.query(`CREATE INDEX "idx_attribute_value_attribute" ON "product_attribute_value" ("attribute_id") `);
        await queryRunner.query(`CREATE TABLE "product_attribute" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "product_id" uuid NOT NULL, "code" character varying(64) NOT NULL, "name" character varying(128) NOT NULL, "sort_order" integer NOT NULL DEFAULT '0', "version" integer NOT NULL DEFAULT '1', "is_archived" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_f9b91f38df3dbbe481d9e056e5e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_product_attribute_product_code" ON "product_attribute" ("product_id", "code") `);
        await queryRunner.query(`CREATE INDEX "idx_product_attribute_product" ON "product_attribute" ("product_id") `);
        await queryRunner.query(`CREATE TABLE "product_variant_option" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "product_id" uuid NOT NULL, "variant_id" uuid NOT NULL, "attribute_id" uuid NOT NULL, "attribute_value_id" uuid NOT NULL, CONSTRAINT "PK_96cb122c3060e8669a31593ddac" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_variant_option_variant_attribute_unique" ON "product_variant_option" ("variant_id", "attribute_id") `);
        await queryRunner.query(`CREATE INDEX "idx_variant_option_product_attribute_value" ON "product_variant_option" ("product_id", "attribute_value_id") `);
        await queryRunner.query(`CREATE INDEX "idx_variant_option_attribute_value" ON "product_variant_option" ("attribute_value_id") `);
        await queryRunner.query(`CREATE INDEX "idx_variant_option_variant" ON "product_variant_option" ("variant_id") `);
        await queryRunner.query(`CREATE TABLE "product_variant" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "product_id" uuid NOT NULL, "sku" character varying(128) NOT NULL, "price" numeric(15,2) NOT NULL, "stock" integer NOT NULL DEFAULT '0', "is_active" boolean NOT NULL DEFAULT true, "is_archived" boolean NOT NULL DEFAULT false, "version" integer NOT NULL DEFAULT '1', "attribute_value_ids" jsonb NOT NULL, "attribute_value_hash" character varying(512) NOT NULL, CONSTRAINT "UQ_f4dc2c0888b66d547c175f090e2" UNIQUE ("sku"), CONSTRAINT "PK_1ab69c9935c61f7c70791ae0a9f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_product_variant_product_value_hash_unique" ON "product_variant" ("product_id", "attribute_value_hash") `);
        await queryRunner.query(`CREATE INDEX "idx_product_variant_value_ids_gin" ON "product_variant" ("attribute_value_ids") `);
        await queryRunner.query(`CREATE INDEX "idx_product_variant_product_active" ON "product_variant" ("product_id") WHERE "is_active" = true AND "is_archived" = false`);
        await queryRunner.query(`CREATE INDEX "idx_product_variant_product" ON "product_variant" ("product_id") `);
        await queryRunner.query(`ALTER TABLE "product" ADD "is_archived" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "product" ADD "version" integer NOT NULL DEFAULT '1'`);
        await queryRunner.query(`CREATE INDEX "idx_product_active" ON "product" ("is_active") `);
        await queryRunner.query(`ALTER TABLE "product_attribute_value" ADD CONSTRAINT "FK_af69a6cd28d35dc8463762272ed" FOREIGN KEY ("attribute_id") REFERENCES "product_attribute"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "product_attribute" ADD CONSTRAINT "FK_c8f119684d209b55cf5e8b42532" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "product_variant_option" ADD CONSTRAINT "FK_1321403a59d21d7910e332ab62a" FOREIGN KEY ("variant_id") REFERENCES "product_variant"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "product_variant_option" ADD CONSTRAINT "FK_0e12e8e5b3e02d0ae9c2c0288e2" FOREIGN KEY ("attribute_id") REFERENCES "product_attribute"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "product_variant_option" ADD CONSTRAINT "FK_b50a0687bb556a092113797174b" FOREIGN KEY ("attribute_value_id") REFERENCES "product_attribute_value"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "product_variant" ADD CONSTRAINT "FK_ca67dd080aac5ecf99609960cd2" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_variant" DROP CONSTRAINT "FK_ca67dd080aac5ecf99609960cd2"`);
        await queryRunner.query(`ALTER TABLE "product_variant_option" DROP CONSTRAINT "FK_b50a0687bb556a092113797174b"`);
        await queryRunner.query(`ALTER TABLE "product_variant_option" DROP CONSTRAINT "FK_0e12e8e5b3e02d0ae9c2c0288e2"`);
        await queryRunner.query(`ALTER TABLE "product_variant_option" DROP CONSTRAINT "FK_1321403a59d21d7910e332ab62a"`);
        await queryRunner.query(`ALTER TABLE "product_attribute" DROP CONSTRAINT "FK_c8f119684d209b55cf5e8b42532"`);
        await queryRunner.query(`ALTER TABLE "product_attribute_value" DROP CONSTRAINT "FK_af69a6cd28d35dc8463762272ed"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_active"`);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "version"`);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "is_archived"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_variant_product"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_variant_product_active"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_variant_value_ids_gin"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_variant_product_value_hash_unique"`);
        await queryRunner.query(`DROP TABLE "product_variant"`);
        await queryRunner.query(`DROP INDEX "public"."idx_variant_option_variant"`);
        await queryRunner.query(`DROP INDEX "public"."idx_variant_option_attribute_value"`);
        await queryRunner.query(`DROP INDEX "public"."idx_variant_option_product_attribute_value"`);
        await queryRunner.query(`DROP INDEX "public"."idx_variant_option_variant_attribute_unique"`);
        await queryRunner.query(`DROP TABLE "product_variant_option"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_attribute_product"`);
        await queryRunner.query(`DROP INDEX "public"."idx_product_attribute_product_code"`);
        await queryRunner.query(`DROP TABLE "product_attribute"`);
        await queryRunner.query(`DROP INDEX "public"."idx_attribute_value_attribute"`);
        await queryRunner.query(`DROP INDEX "public"."idx_attribute_value_attribute_value"`);
        await queryRunner.query(`DROP TABLE "product_attribute_value"`);
    }

}
