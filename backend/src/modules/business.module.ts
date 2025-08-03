import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { MeModule } from './me/me.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';

@Module({
	imports: [
		AuthModule,
		PermissionsModule,
		RolesModule,
		UsersModule,
		MeModule,
	],
})
export class BusinessModule { }
