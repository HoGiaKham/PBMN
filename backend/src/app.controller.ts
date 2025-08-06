import { Controller, Get, Inject } from '@nestjs/common';
import { AppService } from './app.service';
import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  @Get()
  async getHello(): Promise<string> {
    await this.cacheManager.set('greeting', 'Hello from Redis cache!', 600000);
    return this.appService.getHello();
  }
}
