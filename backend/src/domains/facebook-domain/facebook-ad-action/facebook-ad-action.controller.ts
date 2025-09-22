import { Controller, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookAdsScaleService } from "./facebook-ad-scale.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/ad-actions")
export class FacebookAdActionController {
  constructor(private readonly fbAdsService: FacebookAdsScaleService) {}
}
