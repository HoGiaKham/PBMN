import { Controller, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookConversationService } from "./facebook-conversation.service";

@UseGuards(JwtAuthGuard)
@Controller('facebook/conversation')
export class FacebookConversationController {
  constructor(private readonly facebookConversationService: FacebookConversationService) { }

}
