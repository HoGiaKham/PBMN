import { Injectable, Inject } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { HttpService } from "@nestjs/axios";
import { firstValueFrom } from "rxjs";

@Injectable()
export class GHTKClient {
  private readonly baseUrl: string;

  constructor(
    private readonly http: HttpService,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
  ) {
    const baseUrl = this.configService.get<string>("GHTK_BASE_URL");
    if (!baseUrl) {
      throw new Error("GHTK_BASE_URL is required in environment variables");
    }
    this.baseUrl = baseUrl;
  }

  async post(url: string, data: any = {}, token: string, partnerCode: string) {
    const res = await firstValueFrom(
      this.http.post(`${this.baseUrl}${url}`, data, {
        headers: {
          Token: token,
          'X-Client-Source': partnerCode,
          'Content-Type': 'application/json',
        },
      }),
    );

    return res.data;
  }

  async get(url: string, token: string, partnerCode?: string) {
    const res = await firstValueFrom(
      this.http.get(`${this.baseUrl}${url}`, {
        headers: {
          Token: token,
          'X-Client-Source': partnerCode,
          'Content-Type': 'application/json',
        },
      }),
    );

    return res.data;
  }
}
