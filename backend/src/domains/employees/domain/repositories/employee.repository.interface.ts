import { EmployeeEntity } from "../entities/employee.entity";

export interface IEmployeeRepository {
  findAll(params: {
    search?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    data: EmployeeEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<EmployeeEntity | null>;

  create(data: Partial<EmployeeEntity>): Promise<EmployeeEntity>;

  update(id: string, data: Partial<EmployeeEntity>): Promise<EmployeeEntity>;

  delete(id: string): Promise<void>;
}
