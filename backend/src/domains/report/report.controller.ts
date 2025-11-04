import { Controller, Get, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { ReportService } from "./report.service";

@UseGuards(JwtAuthGuard)
@Controller("report")
export class ReportController {
	constructor(private readonly reportService: ReportService) { }

	/**
	 * Lấy tổng spend cho dashboard (hôm nay, hôm qua, tuần trước)
	 * GET /report/ad-spend/dashboard
	 */
	@Get("ad-spend/dashboard")
	async getDashboard(): Promise<{
		today: number;
		yesterday: number;
		lastWeek: number;
	}> {
		return this.reportService.getDashboardData();
	}
}
