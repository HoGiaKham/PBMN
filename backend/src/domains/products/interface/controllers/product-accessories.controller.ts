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
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateProductAccessoryDto } from "../../application/dto/create-product-accessory.dto";
import { UpdateProductAccessoryDto } from "../../application/dto/update-product-accessory.dto";
import { BulkUpsertProductAccessoriesDto } from "../../application/dto/bulk-upsert-product-accessories.dto";
import { FindProductAccessoriesUseCase } from "../../application/use-cases/product-accessories/find-product-accessories.usecase";
import { CreateProductAccessoryUseCase } from "../../application/use-cases/product-accessories/create-product-accessory.usecase";
import { UpdateProductAccessoryUseCase } from "../../application/use-cases/product-accessories/update-product-accessory.usecase";
import { DeleteProductAccessoryUseCase } from "../../application/use-cases/product-accessories/delete-product-accessory.usecase";
import { BulkUpsertProductAccessoriesUseCase } from "../../application/use-cases/product-accessories/bulk-upsert-product-accessories.usecase";

@Controller("products/:productId/accessories")
@UseGuards(JwtAuthGuard)
export class ProductAccessoriesController {
  constructor(
    private readonly findProductAccessoriesUseCase: FindProductAccessoriesUseCase,
    private readonly createProductAccessoryUseCase: CreateProductAccessoryUseCase,
    private readonly updateProductAccessoryUseCase: UpdateProductAccessoryUseCase,
    private readonly deleteProductAccessoryUseCase: DeleteProductAccessoryUseCase,
    private readonly bulkUpsertProductAccessoriesUseCase: BulkUpsertProductAccessoriesUseCase,
  ) {}

  /**
   * Lấy danh sách sản phẩm đi kèm của một sản phẩm chính hoặc variant
   *
   * @route GET /products/:productId/accessories
   * @param productId - ID của sản phẩm chính
   * @param variantId - ID của variant (optional, nếu có sẽ lấy accessories của variant đó)
   * @returns Danh sách sản phẩm đi kèm
   *
   * @example
   * GET /products/123e4567-e89b-12d3-a456-426614174000/accessories
   * GET /products/123e4567-e89b-12d3-a456-426614174000/accessories?variantId=456e7890-e89b-12d3-a456-426614174000
   */
  @Get()
  async findProductAccessories(
    @Param("productId") productId: string,
    @Query("variantId") variantId?: string,
  ) {
    if (variantId) {
      return this.findProductAccessoriesUseCase.executeByVariantId(variantId);
    }
    return this.findProductAccessoriesUseCase.execute(productId);
  }

  /**
   * Tạo sản phẩm đi kèm mới
   *
   * @route POST /products/:productId/accessories
   * @param productId - ID của sản phẩm chính
   * @body CreateProductAccessoryDto - Thông tin sản phẩm đi kèm
   * @body accessoryProductId - ID của sản phẩm đi kèm (required)
   * @body quantity - Số lượng (optional, mặc định: 1)
   * @body displayOrder - Thứ tự hiển thị (optional, mặc định: 0)
   * @body note - Ghi chú (optional)
   * @returns Sản phẩm đi kèm đã được tạo
   *
   * @example
   * POST /products/123e4567-e89b-12d3-a456-426614174000/accessories
   * {
   *   "accessoryProductId": "456e7890-e89b-12d3-a456-426614174000",
   *   "quantity": 2,
   *   "displayOrder": 1
   * }
   */
  @Post()
  async createProductAccessory(
    @Param("productId") productId: string,
    @Body() dto: Omit<CreateProductAccessoryDto, "mainProductId">,
  ) {
    return this.createProductAccessoryUseCase.execute({
      ...dto,
      mainProductId: productId,
    });
  }

  /**
   * Cập nhật sản phẩm đi kèm
   *
   * @route PUT /products/:productId/accessories/:id
   * @param productId - ID của sản phẩm chính
   * @param id - ID của sản phẩm đi kèm cần cập nhật
   * @body UpdateProductAccessoryDto - Thông tin cần cập nhật
   * @returns Sản phẩm đi kèm đã được cập nhật
   *
   * @example
   * PUT /products/123e4567-e89b-12d3-a456-426614174000/accessories/789e0123-e89b-12d3-a456-426614174000
   * {
   *   "quantity": 3,
   *   "displayOrder": 2
   * }
   */
  @Put(":id")
  async updateProductAccessory(
    @Param("productId") productId: string,
    @Param("id") id: string,
    @Body() dto: UpdateProductAccessoryDto,
  ) {
    return this.updateProductAccessoryUseCase.execute(id, dto);
  }

  /**
   * Xóa sản phẩm đi kèm
   *
   * @route DELETE /products/:productId/accessories/:id
   * @param productId - ID của sản phẩm chính
   * @param id - ID của sản phẩm đi kèm cần xóa
   * @returns { success: true }
   *
   * @example
   * DELETE /products/123e4567-e89b-12d3-a456-426614174000/accessories/789e0123-e89b-12d3-a456-426614174000
   */
  @Delete(":id")
  async deleteProductAccessory(
    @Param("productId") productId: string,
    @Param("id") id: string,
  ) {
    await this.deleteProductAccessoryUseCase.execute(id);
    return { success: true };
  }

  /**
   * Bulk upsert sản phẩm đi kèm
   * Xóa tất cả sản phẩm đi kèm hiện tại và tạo mới danh sách
   *
   * @route POST /products/:productId/accessories/bulk-upsert
   * @param productId - ID của sản phẩm chính
   * @body BulkUpsertProductAccessoriesDto - Danh sách sản phẩm đi kèm
   * @body accessories - Mảng các sản phẩm đi kèm (required)
   * @returns Danh sách sản phẩm đi kèm đã được tạo
   *
   * @example
   * POST /products/123e4567-e89b-12d3-a456-426614174000/accessories/bulk-upsert
   * {
   *   "accessories": [
   *     {
   *       "accessoryProductId": "456e7890-e89b-12d3-a456-426614174000",
   *       "quantity": 2,
   *       "displayOrder": 1
   *     },
   *     {
   *       "accessoryProductId": "789e0123-e89b-12d3-a456-426614174000",
   *       "quantity": 1,
   *       "displayOrder": 2
   *     }
   *   ]
   * }
   */
  @Post("bulk-upsert")
  async bulkUpsertProductAccessories(
    @Param("productId") productId: string,
    @Body() dto: Omit<BulkUpsertProductAccessoriesDto, "mainProductId">,
  ) {
    return this.bulkUpsertProductAccessoriesUseCase.execute({
      ...dto,
      mainProductId: productId,
    });
  }
}
