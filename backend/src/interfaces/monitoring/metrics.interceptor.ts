import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { InjectMetric } from "@willsoto/nestjs-prometheus";
import { Counter, Histogram } from "prom-client";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(
    @InjectMetric("http_request_duration_seconds")
    private readonly httpDur: Histogram<string>,
    @InjectMetric("http_requests_total")
    private readonly httpTotal: Counter<string>,
  ) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<any> {
    const req: any = ctx.switchToHttp().getRequest();
    const res: any = ctx.switchToHttp().getResponse();

    const method = req?.method || "UNKNOWN";
    // Lấy route chuẩn hoá (tránh id động để không nổ cardinality)
    const route =
      req?.route?.path || // Express
      req?.routeOptions?.url || // Fastify (Nest Fastify)
      req?.originalUrl?.split("?")[0] ||
      req?.url?.split("?")[0] ||
      "unknown";

    const start = process.hrtime.bigint();

    const observe = (statusCode: number) => {
      const seconds = Number(process.hrtime.bigint() - start) / 1e9;
      const status = String(statusCode);
      this.httpDur.labels(method, route, status).observe(seconds);
      this.httpTotal.labels(method, route, status).inc();
    };

    return next.handle().pipe(
      tap({
        next: () => observe(res?.statusCode ?? 200),
        error: () => observe(res?.statusCode ?? 500),
      }),
    );
  }
}
