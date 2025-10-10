import { UseInterceptors } from "@nestjs/common";
import { ClassConstructor } from "class-transformer";
import { SerializeInterceptor } from "../interceptors/serialize.interceptor";

/**
 * Serialize Decorator
 * 
 * Tự động transform response thành DTO cụ thể
 * Chỉ trả về các fields có @Expose() trong DTO
 * 
 * Usage:
 * @Serialize(UserResponseDto)
 * @Get()
 * async getUser() { ... }
 */
export function Serialize<T>(dto: ClassConstructor<T>) {
  return UseInterceptors(new SerializeInterceptor(dto));
}

