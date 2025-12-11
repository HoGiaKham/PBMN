import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";
import { Repository } from "typeorm";
import { CustomerEntity } from "../../../customers/domain/entities/customer.entity";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { FindOrdersByCustomerIdUseCase } from "../../../orders/application/use-cases/find-orders-by-customer-id.usecase";
import { OrderEntity } from "../../../orders/domain/entities/order.entity";

@Injectable()
export class LookupTelesalesTaskUseCase {
  constructor(
    @InjectRepository(CustomerEntity)
    private readonly customerRepository: Repository<CustomerEntity>,
    @InjectRepository(TelesalesTaskEntity)
    private readonly taskEntityRepository: Repository<TelesalesTaskEntity>,
    private readonly findOrdersByCustomerId: FindOrdersByCustomerIdUseCase,
  ) {}

  /**
   * Execute use case: Tra cứu customer và tasks
   */
  async execute(params: {
    customerId?: string;
    psid?: string;
    conversationId?: string;
    phones?: PhoneNumberVariants;
  }): Promise<{
    customerById: CustomerEntity | null;
    customerBySearch: CustomerEntity | null;
    isSameCustomer: boolean;
    tasks: TelesalesTaskEntity[];
    ordersById: OrderEntity[];
    ordersBySearch: OrderEntity[];
  }> {
    const { customerId, psid, conversationId, phones } = params;

    // 1. Tìm customer theo ID (nếu có)
    let customerById: CustomerEntity | null = null;
    if (customerId) {
      customerById = await this.customerRepository.findOne({
        where: { id: customerId },
      });
    }

    // 2. Tìm customer theo psid, conversationId, hoặc phones
    // Sử dụng customerRepository trực tiếp thay vì customersService để tránh circular dependency
    let customerBySearch: CustomerEntity | null = null;
    if (psid || conversationId || (phones && phones.length > 0)) {
      const customerPhones =
        phones?.map((p) => ({
          international: p.international,
          national: p.national,
        })) || [];

      // Import ICustomerRepository để sử dụng method findByPhonesOrPsidOrConversationId
      // Tạm thời sử dụng query trực tiếp
      const queryBuilder =
        this.customerRepository.createQueryBuilder("customer");
      const conditions: string[] = [];
      const parameters: Record<string, any> = {};

      if (customerPhones.length > 0) {
        const phoneConditions: string[] = [];
        customerPhones.forEach((phone, index) => {
          const intKey = `phoneInt${index}`;
          const natKey = `phoneNat${index}`;
          parameters[intKey] = phone.international;
          parameters[natKey] = phone.national;
          phoneConditions.push(
            `(
              customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('international', CAST(:${intKey} AS text))) OR
              customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('national', CAST(:${natKey} AS text)))
            )`,
          );
        });
        if (phoneConditions.length > 0) {
          conditions.push(`(${phoneConditions.join(" OR ")})`);
        }
      }

      if (psid) {
        parameters.psid = psid;
        conditions.push(
          `customer.metadata->'sources' @> jsonb_build_array(jsonb_build_object('psid', CAST(:psid AS text)))`,
        );
      }

      if (conversationId) {
        parameters.conversationId = conversationId;
        conditions.push(
          `customer.metadata->'sources' @> jsonb_build_array(jsonb_build_object('conversationId', CAST(:conversationId AS text)))`,
        );
      }

      if (conditions.length > 0) {
        queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);
        queryBuilder.limit(1);
        customerBySearch = await queryBuilder.getOne();
      }
    }

    // 3. Kiểm tra 2 customer có khớp không (cùng 1 row trong DB)
    const isSameCustomer =
      customerById && customerBySearch
        ? customerById.id === customerBySearch.id
        : false;

    // 4. Tìm tasks theo psid, conversationId, hoặc phones
    const phoneArray =
      phones?.map((p) => ({
        international: p.international,
        national: p.national,
        raw: p.raw,
      })) || [];

    // Tìm tất cả tasks (không chỉ is_complete = false) bằng cách query trực tiếp
    // Sử dụng taskEntityRepository trực tiếp từ TypeORM
    const taskQueryBuilder = this.taskEntityRepository
      .createQueryBuilder("task")
      .leftJoinAndSelect("task.assignedUser", "assignedUser")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.customer", "customer")
      .orderBy("task.createdAt", "DESC");

    const taskConditions: string[] = [];
    const taskParameters: Record<string, any> = {};

    if (conversationId) {
      taskConditions.push("task.metadata->>'conversationId' = :conversationId");
      taskParameters.conversationId = conversationId;
    }

    if (psid) {
      taskConditions.push("task.metadata->>'psid' = :psid");
      taskParameters.psid = psid;
    }

    if (phoneArray.length > 0) {
      const phoneTaskConditions: string[] = [];
      phoneArray.forEach((phone, index) => {
        const intKey = `taskPhoneInt${index}`;
        const natKey = `taskPhoneNat${index}`;
        taskParameters[intKey] = phone.international;
        taskParameters[natKey] = phone.national;
        phoneTaskConditions.push(
          `(
            task.phones::jsonb @> jsonb_build_array(jsonb_build_object('international', CAST(:${intKey} AS text))) OR
            task.phones::jsonb @> jsonb_build_array(jsonb_build_object('national', CAST(:${natKey} AS text)))
          )`,
        );
      });
      if (phoneTaskConditions.length > 0) {
        taskConditions.push(`(${phoneTaskConditions.join(" OR ")})`);
      }
    }

    let tasks: TelesalesTaskEntity[] = [];
    if (taskConditions.length > 0) {
      taskQueryBuilder.where(
        `(${taskConditions.join(" OR ")})`,
        taskParameters,
      );
      tasks = await taskQueryBuilder.getMany();
    }

    // 5. Lấy orders cho customerById và customerBySearch
    const ordersById: OrderEntity[] = [];
    const ordersBySearch: OrderEntity[] = [];

    if (customerById?.id) {
      try {
        const orders = await this.findOrdersByCustomerId.execute(
          customerById.id,
        );
        ordersById.push(...orders);
      } catch (error) {
        console.error("Failed to fetch orders for customerById:", error);
      }
    }

    if (customerBySearch?.id && customerBySearch.id !== customerById?.id) {
      try {
        const orders = await this.findOrdersByCustomerId.execute(
          customerBySearch.id,
        );
        ordersBySearch.push(...orders);
      } catch (error) {
        console.error("Failed to fetch orders for customerBySearch:", error);
      }
    }

    return {
      customerById,
      customerBySearch,
      isSameCustomer,
      tasks,
      ordersById,
      ordersBySearch,
    };
  }
}
