import { HttpService } from "@nestjs/axios";
import { Inject, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { firstValueFrom } from "rxjs";

@Injectable()
export class MisaClient {
  private readonly baseUrl: string;

  constructor(
    private readonly http: HttpService,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
  ) {
    const baseUrl = this.configService.get<string>("MISA_BASE_URL");
    if (!baseUrl) {
      throw new Error("MISA_BASE_URL is required in environment variables");
    }
    this.baseUrl = baseUrl;
  }

  async post({ url, body, header }: { url: string, body?: any, header?: any }) {

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...header
    };

    const res = await firstValueFrom(
      this.http.post(`${this.baseUrl}${url}`, { ...body }, { headers }),
    );

    return res.data;
  }

  async postForm({
    url,
    body,
    header,
  }: {
    url: string;
    body: Record<string, string>;
    header?: any;
  }) {
    const params = new URLSearchParams(body);

    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
      ...header,
    };

    const res = await firstValueFrom(
      this.http.post(`${this.baseUrl}${url}`, params.toString(), { headers }),
    );

    return res.data;
  }
}
