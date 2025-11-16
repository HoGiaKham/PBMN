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
import { ProductsService } from "./products.service";
import { CreateProductDto } from "./dto/create-product.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { GetProductDto } from "./dto/get-product.dto";
import { CreateProductCategoryDto } from "./dto/create-product-category.dto";
import { UpdateProductCategoryDto } from "./dto/update-product-category.dto";
import { GetProductCategoryDto } from "./dto/get-product-category.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";

@Controller("products")
@UseGuards(JwtAuthGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // ============ PRODUCT ENDPOINTS ============

  @Get()
  async findAllProducts(@Query() dto: GetProductDto) {
    return this.productsService.findAllProducts(dto);
  }

  @Get(":id")
  async findProductById(@Param("id") id: string) {
    return this.productsService.findProductById(id);
  }

  @Post()
  async createProduct(@Body() dto: CreateProductDto) {
    return this.productsService.createProduct(dto);
  }

  @Put(":id")
  async updateProduct(@Param("id") id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.updateProduct(id, dto);
  }

  @Delete(":id")
  async deleteProduct(@Param("id") id: string) {
    await this.productsService.deleteProduct(id);
    return { success: true };
  }

  // ============ PRODUCT CATEGORY ENDPOINTS ============

  @Get("categories/all")
  async findAllCategories(@Query() dto: GetProductCategoryDto) {
    return this.productsService.findAllCategories(dto);
  }

  @Get("categories/:id")
  async findCategoryById(@Param("id") id: string) {
    return this.productsService.findCategoryById(id);
  }

  @Post("categories")
  async createCategory(@Body() dto: CreateProductCategoryDto) {
    return this.productsService.createCategory(dto);
  }

  @Put("categories/:id")
  async updateCategory(
    @Param("id") id: string,
    @Body() dto: UpdateProductCategoryDto,
  ) {
    return this.productsService.updateCategory(id, dto);
  }

  @Delete("categories/:id")
  async deleteCategory(@Param("id") id: string) {
    await this.productsService.deleteCategory(id);
    return { success: true };
  }
}
