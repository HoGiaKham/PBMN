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
    this.baseUrl =
      this.configService.get<string>("GHTK_BASE_URL") ||
      "https://services.giaohangtietkiem.vn";
  }

  async post(url: string, data: any, token: string, clientSource: string) {
    const res = await firstValueFrom(
      this.http.post(`${this.baseUrl}${url}`, data, {
        headers: {
          Token: token,
          'X-Client-Source': clientSource,
          'Content-Type': 'application/json',
        },
      }),
    );

    return res.data;
  }

  async get(url: string, token: string, clientSource: string) {
    const res = await firstValueFrom(
      this.http.get(`${this.baseUrl}${url}`, {
        headers: {
          Token: token,
          'X-Client-Source': clientSource,
        },
      }),
    );

    return res.data;
  }
}
