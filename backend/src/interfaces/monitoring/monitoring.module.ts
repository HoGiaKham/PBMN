import { Module } from "@nestjs/common";
import {
  PrometheusModule,
  makeHistogramProvider,
  makeCounterProvider,
} from "@willsoto/nestjs-prometheus";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { MetricsInterceptor } from "./metrics.interceptor";

@Module({
  imports: [
    PrometheusModule.register({
      path: "/metrics", // endpoint cho Prometheus
      defaultMetrics: { enabled: true }, // RAM/CPU/event loop...
    }),
  ],
  providers: [
    // HTTP latency histogram
    makeHistogramProvider({
      name: "http_request_duration_seconds",
      help: "HTTP request duration (s)",
      labelNames: ["method", "route", "status"],
      buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    }),
    // Request counter theo status
    makeCounterProvider({
      name: "http_requests_total",
      help: "Total HTTP requests",
      labelNames: ["method", "route", "status"],
    }),
    { provide: APP_INTERCEPTOR, useClass: MetricsInterceptor },
  ],
})
export class MonitoringModule {}
