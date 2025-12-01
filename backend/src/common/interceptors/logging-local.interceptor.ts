import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  Logger,
} from "@nestjs/common";
import { Observable, tap, catchError } from "rxjs";
import { throwError } from "rxjs";

@Injectable()
export class LoggingLocalInterceptor implements NestInterceptor {
  private readonly logger = new Logger("HTTP");

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const method = req.method;
    const url = req.originalUrl;
    const now = Date.now();

    const res = context.switchToHttp().getResponse();

    return next.handle().pipe(
      tap(() => {
        const statusCode = res.statusCode;
        const duration = Date.now() - now;
        this.logger.log(`[${method}] ${url} - ${statusCode} - ${duration}ms`);
      }),
      catchError((err) => {
        const statusCode = err?.status || 500;
        const duration = Date.now() - now;
        this.logger.error(
          `[${method}] ${url} - ${statusCode} - ${duration}ms - Error: ${err?.message}`,
        );
        return throwError(() => err);
      }),
    );
  }
}
