import { Column } from "typeorm";

/**
 * Provides auditable timestamp columns shared across entities.
 */
export abstract class BaseTestingEntity {
  @Column({ type: "jsonb", nullable: true, name: "import_metadata" })
  importMetadata?: Record<string, any> | null;
  testng;
}
