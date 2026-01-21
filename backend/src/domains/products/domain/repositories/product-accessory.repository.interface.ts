import { ProductAccessoryEntity } from "../entities/product-accessory.entity";

export interface IProductAccessoryRepository {
  /**
   * Lấy tất cả sản phẩm đi kèm của một sản phẩm chính
   */
  findByMainProductId(mainProductId: string): Promise<ProductAccessoryEntity[]>;

  /**
   * Lấy tất cả sản phẩm đi kèm của một variant của sản phẩm chính
   */
  findByMainVariantId(mainVariantId: string): Promise<ProductAccessoryEntity[]>;

  /**
   * Lấy một sản phẩm đi kèm theo ID
   */
  findById(id: string): Promise<ProductAccessoryEntity | null>;

  /**
   * Tạo sản phẩm đi kèm mới
   */
  create(data: Partial<ProductAccessoryEntity>): Promise<ProductAccessoryEntity>;

  /**
   * Cập nhật sản phẩm đi kèm
   */
  update(
    id: string,
    data: Partial<ProductAccessoryEntity>,
  ): Promise<ProductAccessoryEntity>;

  /**
   * Xóa sản phẩm đi kèm
   */
  delete(id: string): Promise<void>;

  /**
   * Xóa tất cả sản phẩm đi kèm của một sản phẩm chính
   */
  deleteByMainProductId(mainProductId: string): Promise<void>;

  /**
   * Xóa tất cả sản phẩm đi kèm của một variant của sản phẩm chính
   */
  deleteByMainVariantId(mainVariantId: string): Promise<void>;

  /**
   * Kiểm tra xem sản phẩm đi kèm đã tồn tại chưa
   */
  exists(
    mainProductId: string,
    accessoryProductId: string,
    mainVariantId?: string | null,
    accessoryVariantId?: string | null,
  ): Promise<boolean>;
}
