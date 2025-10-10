import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";
import { plainToInstance, ClassConstructor } from "class-transformer";

/**
 * Serialize Interceptor
 * 
 * Transform response data thành DTO cụ thể
 * Sử dụng class-transformer để:
 * - Chỉ expose các fields có @Expose()
 * - Exclude các fields có @Exclude()
 * - Transform data theo rules
 * 
 * Dùng với @Serialize(DtoClass) decorator
 */
@Injectable()
export class SerializeInterceptor<T> implements NestInterceptor {
  constructor(private readonly dto: ClassConstructor<T>) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => {
        // Transform sang DTO class, loại bỏ fields không có @Expose()
        return plainToInstance(this.dto, data, {
          excludeExtraneousValues: true, // Chỉ giữ fields có @Expose()
          enableImplicitConversion: true,
        });
      }),
    );
  }
}

