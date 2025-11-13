import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  ValidateNested,
  IsObject,
} from "class-validator";
import { Type } from "class-transformer";

export class ReceiptElement {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsNumber()
  quantity: number;

  @IsNumber()
  price: number;

  @IsString()
  @IsOptional()
  subtitle?: string;

  @IsString()
  @IsOptional()
  image_url?: string;
}

export class ReceiptSummary {
  @IsNumber()
  total_cost: number;

  @IsNumber()
  @IsOptional()
  subtotal?: number = 0;

  @IsNumber()
  @IsOptional()
  shipping_cost?: number = 0;

  @IsNumber()
  @IsOptional()
  total_tax?: number = 0;
}

export class ReceiptAddress {
  @IsString()
  @IsOptional()
  street_1?: string;

  @IsString()
  @IsOptional()
  street_2?: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsOptional()
  postal_code?: string;

  @IsString()
  @IsOptional()
  state?: string;

  @IsString()
  @IsOptional()
  country?: string;
}

export class SendReceiptTemplateDto {
  @IsString()
  @IsNotEmpty()
  psid: string;

  @IsString()
  @IsNotEmpty()
  conversationId: string;

  @IsString()
  @IsNotEmpty()
  channelId: string;

  @IsString()
  @IsNotEmpty()
  recipient_name: string;

  @IsString()
  @IsNotEmpty()
  order_number: string;

  @IsString()
  @IsNotEmpty()
  currency: string;

  @IsString()
  @IsOptional()
  payment_method?: string;

  @IsString()
  @IsOptional()
  order_url?: string;

  @IsString()
  @IsOptional()
  timestamp?: string;

  @IsObject()
  @ValidateNested()
  @Type(() => ReceiptSummary)
  summary: ReceiptSummary;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReceiptElement)
  elements: ReceiptElement[];

  @IsObject()
  @IsOptional()
  @ValidateNested()
  @Type(() => ReceiptAddress)
  address?: ReceiptAddress;
}
