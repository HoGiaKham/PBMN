// monitoring/metrics.interceptor.ts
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

function normalizePath(p = "") {
  return p
    .replace(/\/\d+(\b|$)/g, "/:id")
    .replace(/[0-9a-fA-F-]{8,}/g, ":hash");
}
function pickRoute(req: any) {
  // Express: route.path / baseUrl + path
  const e =
    req?.route?.path ??
    (req?.baseUrl ? req.baseUrl + (req.path || "") : undefined) ??
    req?.originalUrl?.split("?")[0] ??
    req?.url?.split("?")[0] ??
    "unknown";
  return normalizePath(e);
}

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

    const route = pickRoute(req);
    if (route === "/metrics") {
      // tránh đếm chính request scrape của Prometheus
      return next.handle();
    }

    const method = (req?.method || "UNKNOWN").toUpperCase();
    const start = process.hrtime.bigint();

    const observe = (statusCode: number) => {
      const seconds = Number(process.hrtime.bigint() - start) / 1e9;
      const status = String(statusCode || 0);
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
