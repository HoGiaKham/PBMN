import { IntegrationConfigEntity } from "../entities/integration-config.entity";
import {
  IntegrationProvider,
  IntegrationType,
} from "src/shared/enums/integration.enums";

export interface IIntegrationConfigRepository {
  findById(id: string): Promise<IntegrationConfigEntity | null>;
  findAll(): Promise<IntegrationConfigEntity[]>;
  findByType(type: IntegrationType): Promise<IntegrationConfigEntity[]>;
  findByProvider(
    provider: IntegrationProvider,
  ): Promise<IntegrationConfigEntity[]>;
  findActiveByProvider(
    provider: IntegrationProvider,
  ): Promise<IntegrationConfigEntity[]>;
  findActiveByProviderOrdered(
    provider: IntegrationProvider,
  ): Promise<IntegrationConfigEntity[]>;
  create(
    entity: Partial<IntegrationConfigEntity>,
  ): Promise<IntegrationConfigEntity>;
  update(id: string, entity: Partial<IntegrationConfigEntity>): Promise<void>;
  updateByProvider(
    provider: IntegrationProvider,
    entity: Partial<IntegrationConfigEntity>,
  ): Promise<void>;
  delete(id: string): Promise<void>;
}
