import { Injectable, Inject } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { HttpService } from "@nestjs/axios";
import { firstValueFrom } from "rxjs";

@Injectable()
export class SPXClient {
  private readonly baseUrl: string;

  constructor(
    private readonly http: HttpService,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
  ) {
    const baseUrl = this.configService.get<string>("SPX_BASE_URL");
    if (!baseUrl) {
      throw new Error("SPX_BASE_URL is required in environment variables");
    }
    this.baseUrl = baseUrl;
  }

  async post(url: string, data?: any, metadata?: any) {
    throw new Error("SPX post method not yet implemented");
  }

  async get(url: string, metadata?: any) {
    throw new Error("SPX get method not yet implemented");
  }

  getBaseUrl() {
    return this.baseUrl;
  }
}

