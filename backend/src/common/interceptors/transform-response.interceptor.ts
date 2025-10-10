import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";
import { instanceToPlain } from "class-transformer";

/**
 * Transform Response Interceptor
 * 
 * Tự động transform entities thành plain objects
 * → Loại bỏ các fields có @Exclude() decorator
 * → Serialize theo class-transformer rules
 * 
 * Apply globally để đảm bảo KHÔNG BAO GIỜ leak sensitive data
 */
@Injectable()
export class TransformResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => {
        // Transform entities sang plain objects
        // Các fields có @Exclude() sẽ tự động bị loại bỏ
        return instanceToPlain(data);
      }),
    );
  }
}

