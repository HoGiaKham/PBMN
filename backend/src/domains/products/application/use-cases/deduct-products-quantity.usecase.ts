import {
  Inject,
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource, EntityManager } from "typeorm";
import { ProductEntity } from "../../domain/entities/product.entity";
import { DeductProductsQuantityDto } from "../dto/deduct-product-quantity.dto";

/**
 * Use case: Trừ số lượng của một list products (transaction)
 * Đảm bảo tính atomicity - nếu một sản phẩm không đủ số lượng, toàn bộ transaction sẽ rollback
 */
@Injectable()
export class DeductProductsQuantityUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async execute(dto: DeductProductsQuantityDto): Promise<{
    success: boolean;
    updatedProducts: ProductEntity[];
    totalDeducted: number;
  }> {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException(
        "Danh sách sản phẩm cần trừ số lượng không được rỗng",
      );
    }

    return this.dataSource.transaction(async (manager: EntityManager) => {
      const productRepo = manager.getRepository(ProductEntity);
      const updatedProducts: ProductEntity[] = [];
      let totalDeducted = 0;

      // Bước 1: Validate tất cả sản phẩm và kiểm tra số lượng đủ không
      const productChecks: Array<{
        product: ProductEntity;
        item: { productId: string; quantity: number };
      }> = [];

      for (const item of dto.items) {
        const product = await productRepo.findOne({
          where: { id: item.productId },
        });

        if (!product) {
          throw new NotFoundException(
            `Product with id ${item.productId} not found`,
          );
        }

        // Kiểm tra sản phẩm có đang active không
        if (!product.isActive) {
          throw new BadRequestException(
            `Product ${product.name} (${item.productId}) is not active`,
          );
        }

        // Kiểm tra số lượng hiện có có đủ để trừ không
        const currentQuantity = product.quantity || 0;
        if (currentQuantity < item.quantity) {
          throw new BadRequestException(
            `Product ${product.name} (${item.productId}) không đủ số lượng. Hiện có: ${currentQuantity}, cần trừ: ${item.quantity}`,
          );
        }

        productChecks.push({ product, item });
      }

      // Bước 2: Nếu tất cả đều hợp lệ, thực hiện trừ số lượng
      for (const { product, item } of productChecks) {
        const newQuantity = (product.quantity || 0) - item.quantity;

        await productRepo.update(item.productId, {
          quantity: newQuantity,
        });

        // Lấy lại product đã cập nhật
        const updatedProduct = await productRepo.findOne({
          where: { id: item.productId },
          relations: ["category"],
        });

        if (!updatedProduct) {
          throw new NotFoundException(
            `Product with id ${item.productId} not found after update`,
          );
        }

        updatedProducts.push(updatedProduct);
        totalDeducted += item.quantity;
      }

      return {
        success: true,
        updatedProducts,
        totalDeducted,
      };
    });
  }
}
