import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Inject,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Cache } from 'cache-manager';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { createHash } from 'crypto';

@Injectable()
export class CacheFromQueryInterceptor implements NestInterceptor {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly prefix: string = 'cache'
  ) { }

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const req = context.switchToHttp().getRequest();
    const query = req.query;

    const sortedKeys = Object.keys(query).sort();
    const queryString = sortedKeys.map((k) => `${k}=${query[k]}`).join('&');
    const hash = createHash('md5').update(queryString).digest('hex');
    const key = `${this.prefix}:${hash}`;

    const cached = await this.cacheManager.get(key);
    if (cached) return of(cached);

    return next.handle().pipe(
      tap((response) => {
        this.cacheManager.set(key, response, 60000); // TTL: 60s
      }),
    );
  }
}
