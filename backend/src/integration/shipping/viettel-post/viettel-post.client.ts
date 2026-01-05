import { Injectable, Inject } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { HttpService } from "@nestjs/axios";
import { firstValueFrom } from "rxjs";

@Injectable()
export class ViettelPostClient {
  private readonly baseUrl: string;

  constructor(
    private readonly http: HttpService,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
  ) {
    const baseUrl = this.configService.get<string>("VIETTEL_POST_BASE_URL");
    if (!baseUrl) {
      throw new Error(
        "VIETTEL_POST_BASE_URL is required in environment variables",
      );
    }
    this.baseUrl = baseUrl;
  }

  async post(url: string, data: any, token?: string) {
    const res = await firstValueFrom(
      this.http.post(`${this.baseUrl}${url}`, data, {
        headers: {
          ...(token ? { Token: token } : {}),
          "Content-Type": "application/json",
        },
      }),
    );

    return res.data;
  }

  async get(url: string, token: string) {
    const res = await firstValueFrom(
      this.http.get(`${this.baseUrl}${url}`, {
        headers: {
          Token: token,
        },
      }),
    );

    return res.data;
  }
}
