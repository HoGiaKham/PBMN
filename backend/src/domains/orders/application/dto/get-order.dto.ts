import { IsOptional, IsString, IsBoolean, IsEnum, IsDateString } from "class-validator";
import { Transform } from "class-transformer";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { ShippingProvider } from "src/shared/enums/order.enums";

export class GetOrderDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  search?: string; // Deprecated: giữ lại để backward compatibility

  @IsOptional()
  @IsString()
  customerSearch?: string; // Tìm kiếm theo tên khách hàng hoặc số điện thoại

  @IsOptional()
  @IsString()
  orderSearch?: string; // Tìm kiếm theo mã đơn hàng, mã đơn ngoài, hoặc người tạo đơn

  @IsOptional()
  @IsString()
  shipmentSearch?: string; // Tìm kiếm theo mã vận đơn

  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  hasShipment?: boolean; // true: đã vận đơn, false: chưa vận đơn, undefined: tất cả

  @IsOptional()
  @IsEnum(ShippingProvider)
  shippingProvider?: ShippingProvider; // Filter theo đơn vị vận chuyển

  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  isPrinted?: boolean; // true: đã in vận đơn, false: chưa in vận đơn, undefined: tất cả

  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  hasVatInvoice?: boolean; // true: đã xuất hóa đơn, false: chưa xuất hóa đơn, undefined: tất cả

  @IsOptional()
  @IsString()
  flowId?: string; // id telesales flow mapping theo table telesales_task của order

  @IsOptional()
  @IsDateString()
  fromDate?: string; // Filter theo ngày tạo (format: YYYY-MM-DD), chỉ lấy ngày, bỏ phần giờ

  @IsOptional()
  @IsDateString()
  toDate?: string; // Filter theo ngày tạo (format: YYYY-MM-DD), chỉ lấy ngày, bỏ phần giờ

  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  disableGenerateInvoice?: boolean; // true: cần xuất hóa đơn thủ công, false: tự động tạo hóa đơn, undefined: tất cả

  @IsOptional()
  @IsString()
  productId?: string; // Filter theo sản phẩm (kiểm tra sản phẩm có trong order items)

  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  hasTaxCode?: boolean; // true: có mã số thuế, false: không có mã số thuế, undefined: tất cả
}
