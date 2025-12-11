import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CustomerEntity } from "../../domain/entities/customer.entity";
import { LookupCustomerDto } from "../dto/lookup-customer.dto";
import { buildPhoneVariantsFromList } from "src/common/helper/handle-phone-number.helper";

/**
 * Use case để lookup customer theo số điện thoại
 * Tìm kiếm các customer có số điện thoại gần giống với số được truyền vào
 */
@Injectable()
export class LookupCustomerUseCase {
  constructor(
    @InjectRepository(CustomerEntity)
    private readonly customerRepository: Repository<CustomerEntity>,
  ) {}

  async execute(dto: LookupCustomerDto): Promise<CustomerEntity[]> {
    const { phone } = dto;

    // Tạo phone variants từ số điện thoại
    const phoneVariants = buildPhoneVariantsFromList([phone]);

    // Tạo danh sách số điện thoại để tìm kiếm
    const searchPhones: string[] = [];
    phoneVariants.forEach((variant) => {
      if (
        variant.international &&
        !searchPhones.includes(variant.international)
      ) {
        searchPhones.push(variant.international);
      }
      if (variant.national && !searchPhones.includes(variant.national)) {
        searchPhones.push(variant.national);
      }
      if (variant.raw && !searchPhones.includes(variant.raw)) {
        searchPhones.push(variant.raw);
      }
    });
    // Thêm số gốc nếu khác với các variants
    if (phone && !searchPhones.includes(phone)) {
      searchPhones.push(phone);
    }

    if (searchPhones.length === 0) {
      return [];
    }

    // Query để tìm customers có số điện thoại khớp
    // Sử dụng JSONB query để tìm trong phones array
    const queryBuilder = this.customerRepository
      .createQueryBuilder("customer")
      .where("customer.phones IS NOT NULL")
      .andWhere("customer.phones::jsonb != '[]'::jsonb");

    // Tạo điều kiện OR cho từng số điện thoại
    const phoneConditions: string[] = [];
    const parameters: Record<string, string> = {};

    searchPhones.forEach((phoneNumber, index) => {
      const intKey = `phoneInt${index}`;
      const natKey = `phoneNat${index}`;
      parameters[intKey] = phoneNumber;
      parameters[natKey] = phoneNumber;

      phoneConditions.push(
        `(
          customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('international', CAST(:${intKey} AS text))) OR
          customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('national', CAST(:${natKey} AS text)))
        )`,
      );
    });

    if (phoneConditions.length > 0) {
      queryBuilder.andWhere(`(${phoneConditions.join(" OR ")})`, parameters);
    }

    // Sắp xếp theo createdAt DESC để lấy customer mới nhất trước
    queryBuilder.orderBy("customer.createdAt", "DESC");

    // Giới hạn kết quả (có thể điều chỉnh sau)
    queryBuilder.limit(10);

    return queryBuilder.getMany();
  }
}
