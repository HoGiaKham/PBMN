import { Module } from "@nestjs/common";
import { AccountsModule } from "./accounts/accounts.module";
import { AuthModule } from "./auth/auth.module";
import { ChannelsModule } from "./channels/channels.module";
import { FacebookAdAccountsModule } from "./facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookConversationModule } from "./facebook-conversations/facebook-conversation.module";
import { FacebookMessageModule } from "./facebook-messages/facebook-message.module";
import { FacebookPagesModule } from "./facebook-pages/facebook-pages.module";
import { FacebookModule } from "./facebook/facebook.module";
import { MarketingModule } from "./marketing/marketing.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { PermissionsModule } from "./permissions/permissions.module";
import { RolesModule } from "./roles/roles.module";
import { UsersModule } from "./users/users.module";
import { TableConfigModule } from "./table-config/table-config.module";
import { UploadModule } from "./upload/upload.module";
import { WorkflowModule } from "./workflow/workflow.module";
import { WorkflowLogsModule } from "./workflow-logs/workflow-logs.module";

@Module({
  imports: [
    AuthModule,
    UploadModule,
    NotificationsModule,
    PermissionsModule,
    RolesModule,
    UsersModule,
    AccountsModule,
    ChannelsModule,
    FacebookModule,
    FacebookPagesModule,
    FacebookAdAccountsModule,
    FacebookConversationModule,
    FacebookMessageModule,
    MarketingModule,
    TableConfigModule,
    WorkflowModule,
    WorkflowLogsModule,
  ],
})
export class DomainsModule {}
