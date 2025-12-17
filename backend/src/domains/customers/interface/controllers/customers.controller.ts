import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CreateCustomerDto } from "../../application/dto/create-customer.dto";
import { UpdateCustomerDto } from "../../application/dto/update-customer.dto";
import { GetCustomerDto } from "../../application/dto/get-customer.dto";
import { LookupCustomerDto } from "../../application/dto/lookup-customer.dto";
import { LookupCustomerUseCase } from "../../application/use-cases/lookup-customer.usecase";
import { FindCustomersUseCase } from "../../application/use-cases/find-customers.usecase";
import { FindCustomerByIdUseCase } from "../../application/use-cases/find-customer-by-id.usecase";
import { CreateCustomerUseCase } from "../../application/use-cases/create-customer.usecase";
import { UpdateCustomerUseCase } from "../../application/use-cases/update-customer.usecase";
import { DeleteCustomerUseCase } from "../../application/use-cases/delete-customer.usecase";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";

/**
 * Controller quản lý Customers
 * Cung cấp các API CRUD cho khách hàng và tìm kiếm theo số điện thoại
 */
@Controller("customers")
@UseGuards(JwtAuthGuard)
export class CustomersController {
  constructor(
    private readonly findCustomersUseCase: FindCustomersUseCase,
    private readonly findCustomerByIdUseCase: FindCustomerByIdUseCase,
    private readonly createCustomerUseCase: CreateCustomerUseCase,
    private readonly updateCustomerUseCase: UpdateCustomerUseCase,
    private readonly deleteCustomerUseCase: DeleteCustomerUseCase,
    private readonly lookupCustomerUseCase: LookupCustomerUseCase,
  ) {}

  /**
   * Lấy danh sách customers với phân trang và filter
   *
   * @route GET /customers
   * @query GetCustomerDto - Các tham số filter và phân trang
   * @query source - Nguồn khách hàng (FACEBOOK, WEBSITE, MANUAL, etc.)
   * @query type - Loại khách hàng (INDIVIDUAL, COMPANY)
   * @query status - Trạng thái khách hàng (ACTIVE, INACTIVE, etc.)
   * @query search - Từ khóa tìm kiếm (tên, email, số điện thoại)
   * @query hasMultiplePhones - Lọc khách hàng có nhiều số điện thoại
   * @query page - Số trang (mặc định: 1)
   * @query limit - Số lượng items mỗi trang (mặc định: 20)
   * @returns Danh sách customers với phân trang
   *
   * @example
   * GET /customers?source=FACEBOOK&status=ACTIVE&page=1&limit=20
   * GET /customers?search=Nguyễn Văn A&hasMultiplePhones=true
   */
  @Get()
  async findAll(@Query() dto: GetCustomerDto) {
    return this.findCustomersUseCase.execute(dto);
  }

  /**
   * Lấy thông tin chi tiết customer theo ID
   *
   * @route GET /customers/:id
   * @param id - ID của customer (UUID)
   * @returns Customer với đầy đủ thông tin
   *
   * @example
   * GET /customers/uuid-123
   */
  @Get(":id")
  async findById(@Param("id") id: string) {
    return this.findCustomerByIdUseCase.execute(id);
  }

  /**
   * Tạo customer mới
   *
   * @route POST /customers
   * @body CreateCustomerDto - Thông tin customer cần tạo
   * @returns Customer vừa được tạo
   *
   * @example
   * POST /customers
   * Body: {
   *   "name": "Nguyễn Văn A",
   *   "email": "nguyenvana@example.com",
   *   "phones": [
   *     { "international": "+84901234567", "national": "0901234567" }
   *   ],
   *   "source": "FACEBOOK",
   *   "type": "INDIVIDUAL",
   *   "status": "ACTIVE"
   * }
   */
  @Post()
  async create(@Body() dto: CreateCustomerDto) {
    return this.createCustomerUseCase.execute(dto);
  }

  /**
   * Cập nhật thông tin customer
   *
   * @route PUT /customers/:id
   * @param id - ID của customer cần cập nhật
   * @body UpdateCustomerDto - Thông tin customer cần cập nhật
   * @returns Customer đã được cập nhật
   *
   * @example
   * PUT /customers/uuid-123
   * Body: {
   *   "name": "Nguyễn Văn B",
   *   "email": "nguyenvanb@example.com",
   *   "status": "INACTIVE"
   * }
   */
  @Put(":id")
  async update(@Param("id") id: string, @Body() dto: UpdateCustomerDto) {
    return this.updateCustomerUseCase.execute(id, dto);
  }

  /**
   * Xóa customer
   *
   * @route DELETE /customers/:id
   * @param id - ID của customer cần xóa
   * @returns Kết quả xóa (success: boolean)
   *
   * @example
   * DELETE /customers/uuid-123
   */
  @Delete(":id")
  async delete(@Param("id") id: string) {
    await this.deleteCustomerUseCase.execute(id);
    return { success: true };
  }

  /**
   * Tìm kiếm customers theo số điện thoại (fuzzy search)
   *
   * @route POST /customers/lookup
   * @body LookupCustomerDto - Số điện thoại cần tìm
   * @returns Danh sách customers có số điện thoại gần giống
   *
   * @description
   * Tìm kiếm các customer có số điện thoại gần giống với số được cung cấp.
   * Hỗ trợ tìm kiếm theo các biến thể của số điện thoại (international, national, raw format).
   *
   * @example
   * POST /customers/lookup
   * Body: { "phone": "0901234567" }
   *
   * Response: [
   *   {
   *     "id": "uuid-1",
   *     "name": "Nguyễn Văn A",
   *     "phones": [
   *       { "international": "+84901234567", "national": "0901234567" }
   *     ]
   *   }
   * ]
   */
  @Post("lookup")
  async lookup(@Body() dto: LookupCustomerDto) {
    return this.lookupCustomerUseCase.execute(dto);
  }
}
