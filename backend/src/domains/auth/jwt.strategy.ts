import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
	constructor(private readonly configService: ConfigService) {
		super({
			jwtFromRequest: ExtractJwt.fromExtractors([
				(req: Request) => {
					return req.cookies?.['auth_token'];
				},
			]),
			ignoreExpiration: false,
			secretOrKey: configService.get<string>('JWT_SECRET') || 'default_secret',
		});
	}

	async validate(payload: any) {
		const { sub, username, exp, iat } = payload;

		// const expDate = new Date(exp * 1000); // convert từ UNIX timestamp (s) -> Date
		// const issuedAt = new Date(iat * 1000);

		// const issuedAtFormatted = issuedAt.toLocaleString('vi-VN', {
		// 	hour12: false,
		// 	timeZone: 'Asia/Ho_Chi_Minh',
		// 	hour: '2-digit',
		// 	minute: '2-digit',
		// 	second: '2-digit',
		// 	day: '2-digit',
		// 	month: '2-digit',
		// 	year: 'numeric',
		// });

		// const expDateFormatted = expDate.toLocaleString('vi-VN', {
		// 	hour12: false,
		// 	timeZone: 'Asia/Ho_Chi_Minh',
		// 	hour: '2-digit',
		// 	minute: '2-digit',
		// 	second: '2-digit',
		// 	day: '2-digit',
		// 	month: '2-digit',
		// 	year: 'numeric',
		// });

		// console.log(`Username Login: ${username}`);
		// console.log(`🔐 Token issued at: ${issuedAtFormatted}`);
		// console.log(`⏳ Token expires at: ${expDateFormatted}`);


		return { id: sub, username, exp, iat };
	}
}
