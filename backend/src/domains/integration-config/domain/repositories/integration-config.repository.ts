import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { IntegrationConfigEntity } from "../entities/integration-config.entity";
import { IIntegrationConfigRepository } from "./integration-config.repository.interface";
import {
  IntegrationProvider,
  IntegrationType,
} from "src/shared/enums/integration.enums";

@Injectable()
export class IntegrationConfigRepository
  implements IIntegrationConfigRepository
{
  constructor(
    @InjectRepository(IntegrationConfigEntity)
    private readonly repository: Repository<IntegrationConfigEntity>,
  ) {}

  async findById(id: string): Promise<IntegrationConfigEntity | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findAll(): Promise<IntegrationConfigEntity[]> {
    return this.repository.find({
      order: { type: "ASC", provider: "ASC", priority: "DESC" },
    });
  }

  async findByType(type: IntegrationType): Promise<IntegrationConfigEntity[]> {
    return this.repository.find({
      where: { type },
      order: { priority: "DESC", createdAt: "DESC" },
    });
  }

  async findByProvider(
    provider: IntegrationProvider,
  ): Promise<IntegrationConfigEntity[]> {
    return this.repository.find({
      where: { provider },
      order: { priority: "DESC", createdAt: "DESC" },
    });
  }

  async findActiveByProvider(
    provider: IntegrationProvider,
  ): Promise<IntegrationConfigEntity[]> {
    return this.repository.find({
      where: { provider, isActive: true },
      order: { priority: "DESC", createdAt: "DESC" },
    });
  }

  async findActiveByProviderOrdered(
    provider: IntegrationProvider,
  ): Promise<IntegrationConfigEntity[]> {
    return this.repository.find({
      where: { provider, isActive: true },
      order: { priority: "DESC", createdAt: "DESC" },
    });
  }

  async create(
    entity: Partial<IntegrationConfigEntity>,
  ): Promise<IntegrationConfigEntity> {
    const newEntity = this.repository.create(entity);
    return this.repository.save(newEntity);
  }

  async update(
    id: string,
    entity: Partial<IntegrationConfigEntity>,
  ): Promise<void> {
    await this.repository.update(id, entity);
  }

  async updateByProvider(
    provider: IntegrationProvider,
    entity: Partial<IntegrationConfigEntity>,
  ): Promise<void> {
    await this.repository.update({ provider }, entity);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
