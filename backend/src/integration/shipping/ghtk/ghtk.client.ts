import { Injectable, Inject } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { HttpService } from "@nestjs/axios";
import { firstValueFrom } from "rxjs";
import { AxiosRequestConfig } from "axios";

/**
 * Metadata cho GHTK request
 */
export interface GHTKRequestMetadata {
  token: string;
  partnerCode?: string;
}

/**
 * Config cho GHTK request
 * Tất cả fields đều optional trừ url
 * Nếu truyền headers thì không cần metadata (có thể tự build headers)
 * Nếu không truyền headers thì cần metadata để tự động build headers mặc định
 */
export interface GHTKRequestConfig {
  url: string;
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  headers?: Record<string, string>;
  params?: Record<string, any>;
  body?: any;
  metadata?: GHTKRequestMetadata;
  responseType?: "json" | "arraybuffer" | "blob" | "text"; // Để xử lý binary response (PDF, image, etc.)
}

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

  /**
   * Gửi request đến GHTK API
   * Method duy nhất để gọi GHTK API, hỗ trợ đầy đủ các HTTP methods
   * Nếu truyền headers thì không cần metadata
   * Nếu không truyền headers thì cần metadata để tự động build headers mặc định
   */
  async request(config: GHTKRequestConfig) {
    const {
      url,
      method = "GET",
      headers,
      params,
      body,
      metadata,
      responseType = "json",
    } = config;

    // Build headers
    let requestHeaders: Record<string, string> = {};

    // Nếu có headers được truyền vào, dùng trực tiếp (không cần metadata)
    if (headers) {
      requestHeaders = {
        ...headers,
      };
    }
    // Nếu không có headers, build từ metadata
    else if (metadata) {
      requestHeaders = {
        token: metadata.token,
      };

      // Thêm partnerCode vào header nếu có
      if (metadata.partnerCode) {
        requestHeaders["X-Client-Source"] = metadata.partnerCode;
      }
    } else {
      // Nếu không có cả headers và metadata, throw error
      throw new Error("Either headers or metadata must be provided");
    }

    // Build axios config
    const axiosConfig: AxiosRequestConfig = {
      method,
      url: `${this.baseUrl}${url}`,
      headers: requestHeaders,
      params,
      data: body,
      responseType, // Hỗ trợ binary response (arraybuffer, blob)
    };

    const res = await firstValueFrom(this.http.request(axiosConfig));

    // Nếu là binary response, trả về cả data và headers để có thể lấy content-type, filename, etc.
    if (responseType === "arraybuffer" || responseType === "blob") {
      return {
        data: res.data,
        headers: res.headers,
        status: res.status,
        statusText: res.statusText,
      };
    }

    return res.data;
  }

  /**
   * Lấy base URL của GHTK API
   */
  getBaseUrl(): string {
    return this.baseUrl;
  }
}
