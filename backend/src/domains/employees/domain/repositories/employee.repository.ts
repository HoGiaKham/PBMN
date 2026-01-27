import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EmployeeEntity } from "../entities/employee.entity";
import { IEmployeeRepository } from "./employee.repository.interface";

@Injectable()
export class EmployeeRepository implements IEmployeeRepository {
  constructor(
    @InjectRepository(EmployeeEntity)
    private readonly repository: Repository<EmployeeEntity>,
  ) {}

  async findAll(params: {
    search?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    data: EmployeeEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { search, isActive, page = 1, limit = 20 } = params;
    const skip = (page - 1) * limit;

    const queryBuilder = this.repository.createQueryBuilder("employee");

    if (isActive !== undefined) {
      queryBuilder.andWhere("employee.isActive = :isActive", { isActive });
    }

    if (search) {
      queryBuilder.andWhere(
        "(employee.code ILIKE :search OR employee.fullName ILIKE :search OR employee.email ILIKE :search OR employee.phone ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    queryBuilder
      .select([
        "employee.id",
        "employee.code",
        "employee.fullName",
        "employee.email",
        "employee.phone",
        "employee.address",
        "employee.createdBy",
        "employee.isActive",
        "employee.createdAt",
        "employee.updatedAt",
      ])
      .leftJoin("employee.creator", "creator")
      .addSelect([
        "creator.id",
        "creator.username",
        "creator.fullName",
      ])
      .skip(skip)
      .take(limit)
      .orderBy("employee.createdAt", "DESC");

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<EmployeeEntity | null> {
    return this.repository
      .createQueryBuilder("employee")
      .select([
        "employee.id",
        "employee.code",
        "employee.fullName",
        "employee.email",
        "employee.phone",
        "employee.address",
        "employee.createdBy",
        "employee.isActive",
        "employee.createdAt",
        "employee.updatedAt",
      ])
      .leftJoin("employee.creator", "creator")
      .addSelect([
        "creator.id",
        "creator.username",
        "creator.fullName",
      ])
      .where("employee.id = :id", { id })
      .getOne();
  }

  async create(data: Partial<EmployeeEntity>): Promise<EmployeeEntity> {
    const employee = this.repository.create(data);
    return this.repository.save(employee);
  }

  async update(id: string, data: Partial<EmployeeEntity>): Promise<EmployeeEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Employee with id ${id} not found after update`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
