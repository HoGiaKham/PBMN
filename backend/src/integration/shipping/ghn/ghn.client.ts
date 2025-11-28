import { Injectable, Inject } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { HttpService } from "@nestjs/axios";
import { firstValueFrom } from "rxjs";

@Injectable()
export class GHNClient {
	private readonly baseUrl: string;

	constructor(
		private readonly http: HttpService,
		@Inject(ConfigService)
		private readonly configService: ConfigService,
	) {
		const baseUrl = this.configService.get<string>("GHN_BASE_URL");
		if (!baseUrl) {
			throw new Error("GHN_BASE_URL is required in environment variables");
		}
		this.baseUrl = baseUrl;
	}

	async post(url: string, data: any, token: string, shopId?: string) {
		const headers: Record<string, string> = {
			"Content-Type": "application/json",
			Token: token,
		};

		if (shopId) {
			headers["ShopId"] = shopId;
		}

		const res = await firstValueFrom(
			this.http.post(`${this.baseUrl}${url}`, data, { headers }),
		);

		return res.data;
	}

	async get(url: string, token: string, shopId?: string) {
		const headers: Record<string, string> = {
			Token: token,
		};

		if (shopId) {
			headers["ShopId"] = shopId;
		}

		const res = await firstValueFrom(
			this.http.get(`${this.baseUrl}${url}`, { headers }),
		);

		return res.data;
	}
}

