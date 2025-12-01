import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  Inject,
} from '@nestjs/common';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { Logger as WinstonLogger } from 'winston';
import { Observable, tap, catchError, throwError } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER)
    private readonly logger: WinstonLogger,
  ) { }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const { method, originalUrl: url } = req;
    const now = Date.now();

    return next.handle().pipe(
      tap(() => {
        this.logger.info('http_request', {
          method,
          url,
          statusCode: res.statusCode,
          duration: Date.now() - now,
        });
      }),
      catchError((err) => {
        this.logger.error('http_error', {
          method,
          url,
          statusCode: err?.status || 500,
          duration: Date.now() - now,
          errorMessage: err.message,
        });

        return throwError(() => err);
      }),
    );
  }
}
