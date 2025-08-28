import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Inject,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { Cache } from "cache-manager";
import { Observable, of } from "rxjs";
import { tap } from "rxjs/operators";
import { createHash } from "crypto";

@Injectable()
export class DynamicCacheInterceptor implements NestInterceptor {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private reflector: Reflector,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const req = context.switchToHttp().getRequest();
    const query = req.query;

    const prefix =
      this.reflector.get<string>(
        "dynamic_cache_prefix",
        context.getHandler(),
      ) || "default";

    const queryString = Object.keys(query)
      .sort()
      .map((k) => `${k}=${query[k]}`)
      .join("&");
    const hash = createHash("md5").update(queryString).digest("hex");
    const key = `${prefix}:${hash}`;
    const registryKey = `${prefix}:keys`;

    const cached = await this.cacheManager.get(key);
    if (cached) return of(cached);

    return next.handle().pipe(
      tap(async (response) => {
        await this.cacheManager.set(key, response, 5 * 60 * 1000); // TTL: 60s

        // Update registry keys
        const existing =
          ((await this.cacheManager.get(registryKey)) as string[]) || [];
        if (!existing.includes(key)) {
          existing.push(key);
          await this.cacheManager.set(registryKey, existing, 5 * 60 * 1000);
        }
      }),
    );
  }
}
