import {
  Inject,
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource, EntityManager } from "typeorm";
import { ProductEntity } from "../../domain/entities/product.entity";
import { ImportProductsDto } from "../dto/import-products.dto";

/**
 * Use case: Nhập hàng vào kho (tăng số lượng sản phẩm)
 * Sử dụng transaction để đảm bảo tính nhất quán
 */
@Injectable()
export class ImportProductsUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async execute(dto: ImportProductsDto): Promise<{
    success: boolean;
    updatedProducts: ProductEntity[];
    totalImported: number;
  }> {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException(
        "Danh sách sản phẩm nhập hàng không được rỗng",
      );
    }

    return this.dataSource.transaction(async (manager: EntityManager) => {
      const productRepo = manager.getRepository(ProductEntity);
      const updatedProducts: ProductEntity[] = [];
      let totalImported = 0;

      // Validate và cập nhật từng sản phẩm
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

        // Tăng số lượng
        const newQuantity = (product.quantity || 0) + item.quantity;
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
        totalImported += item.quantity;
      }

      return {
        success: true,
        updatedProducts,
        totalImported,
      };
    });
  }
}
