import { Module } from "@nestjs/common";
import { AccountsModule } from "./accounts/accounts.module";
import { AuthModule } from "./auth/auth.module";
import { ChannelsModule } from "./channels/channels.module";
import { FacebookDomainModule } from "./facebook-domain/facebook-domain.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { PageWelcomeMessageModule } from "./page-welcome-message/page-welcome-message.module";
import { PermissionsModule } from "./permissions/permissions.module";
import { RolesModule } from "./roles/roles.module";
import { TableConfigModule } from "./table-config/table-config.module";
import { TemplateCampaignModule } from "./template-campaigns/template-campaigns.module";
import { UploadModule } from "./upload/upload.module";
import { UsersModule } from "./users/users.module";
import { WorkflowLogsModule } from "./workflow-logs/workflow-logs.module";
import { WorkflowModule } from "./workflow/workflow.module";
import { FileUploadModule } from "./upload/file-upload.module";
import { GroupChannelChatModule } from "./group-channel-chat/group-channel-chat.module";
import { ConversationTagsModule } from "./conversation-tags/conversation-tags.module";
import { ConversationCommentsModule } from "./conversation-comments/conversation-comments.module";
import { ConversationAdClicksModule } from "./conversation-ad-clicks/conversation-ad-clicks.module";
import { ConversationModule } from "./conversation/conversation.module";
import { QuickReplyTemplateModule } from "./quick-reply-template/quick-reply-template.module";
import { CustomersModule } from "./customers/customers.module";
import { OrdersModule } from "./orders/orders.module";
import { ReportModule } from "./report/report.module";
import { ChatInternalModule } from "./chat-internal/chat-internal.module";
import { ProductsModule } from "./products/products.module";
import { TelesalesModule } from "./telesales/telesales.module";
import { UserGroupsModule } from "./user-groups/user-groups.module";
import { TelesalesFlowAssignmentModule } from "./telesale-flow/telesales-flow-assignment.module";
import { IntegrationConfigModule } from "./integration-config/integration-config.module";
import { AddressModule } from "./address/address.module";
import { CommentModule } from "./comments/comment.module";
import { BlacklistModule } from "./blacklist/blacklist.module";
import { TelesalesFlowDataModule } from "./telesales-flow-data/telesales-flow-data.module";
import { AccountingModule } from "./accounting/accounting.module";
import { EmployeesModule } from "./employees/employees.module";
import { InventoryModule } from './inventory/inventory.module';

@Module({
  imports: [
    AuthModule,
    UploadModule,
    FileUploadModule,
    NotificationsModule,
    PermissionsModule,
    RolesModule,
    UsersModule,
    AccountsModule,
    ChannelsModule,
    PageWelcomeMessageModule,
    TemplateCampaignModule,
    FacebookDomainModule,
    TableConfigModule,
    WorkflowModule,
    WorkflowLogsModule,
    GroupChannelChatModule,
    ConversationTagsModule,
    ConversationCommentsModule,
    ConversationAdClicksModule,
    ConversationModule,
    QuickReplyTemplateModule,
    CustomersModule,
    OrdersModule,
    ProductsModule,
    TelesalesModule,
    UserGroupsModule,
    ReportModule,
    ChatInternalModule,
    TelesalesFlowAssignmentModule,
    IntegrationConfigModule,
    AddressModule,
    CommentModule,
    BlacklistModule,
    TelesalesFlowDataModule,
    AccountingModule,
    EmployeesModule,
    InventoryModule,
  ],
})
export class DomainsModule { }
