export * from "./types/product.types"
export * from "./types/product-category.types"
export {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from "./services/product-service"
export type { GetAllProductsParams } from "./services/product-service"
export {
  getAllProductCategories,
  getProductCategoryById,
  createProductCategory,
  updateProductCategory,
  deleteProductCategory,
} from "./services/product-category-service"
export type { GetAllProductCategoriesParams } from "./services/product-category-service"

