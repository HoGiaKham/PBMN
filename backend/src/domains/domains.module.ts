import { Module } from '@nestjs/common';
import { AccountsModule } from './accounts/accounts.module';
import { AuthModule } from './auth/auth.module';
import { FacebookModule } from './facebook/facebook.module';
import { PermissionsModule } from './permissions/permissions.module';
import { RolesModule } from './roles/roles.module';
import { UsersModule } from './users/users.module';
import { ChannelsModule } from './channels/channels.module';
import { NotificationsModule } from './notifications/notifications.module';
import { FacebookConversationModule } from './facebook-conversations/facebook-conversation.module';
import { FacebookMessageModule } from './facebook-messages/facebook-message.module';

@Module({
	imports: [
		AuthModule,
		NotificationsModule,
		PermissionsModule,
		RolesModule,
		UsersModule,
		AccountsModule,
		ChannelsModule,
		FacebookModule,
		FacebookConversationModule,
		FacebookMessageModule,
	],
})
export class DomainsModule { }
