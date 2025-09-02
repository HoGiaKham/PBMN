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

function normalizePath(p = "") {
  return p
    .replace(/\/\d+(\b|$)/g, "/:id")
    .replace(/[0-9a-fA-F-]{8,}/g, ":hash");
}

function pickRoute(req: any) {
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
      return next.handle(); // bỏ qua scrape
    }

    const method = (req?.method || "UNKNOWN").toUpperCase();
    const start = process.hrtime.bigint();

    // Định nghĩa hàm kết thúc (chỉ chạy 1 lần)
    let done = false;
    const finish = (statusCodeOverride?: number) => {
      if (done) return;
      done = true;
      const ns = process.hrtime.bigint() - start;
      const seconds = Number(ns) / 1e9;
      const statusCode = statusCodeOverride ?? res?.statusCode ?? 0;
      const status = String(statusCode);

      this.httpDur.labels(method, route, status).observe(seconds);
      this.httpTotal.labels(method, route, status).inc();

      // Gỡ listener để tránh rò rỉ
      res.removeListener("finish", onFinish);
      res.removeListener("close", onClose);
    };

    // Khi response thực sự hoàn tất -> statusCode là cuối cùng
    const onFinish = () => finish();
    // Khi client đóng kết nối giữa chừng: có thể coi là 499 (ngang Nginx) hoặc giữ nguyên status hiện có
    const onClose = () => {
      // nếu chưa kết thúc ghi 499, bạn có thể đổi hành vi này nếu muốn
      if (!res.writableEnded) finish(499);
    };

    res.once("finish", onFinish);
    res.once("close", onClose);

    // Không cần tap(next/error) nữa – để finish/close xử lý
    return next.handle();
  }
}
