import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const Timezone = createParamDecorator(
	(_: unknown, ctx: ExecutionContext): string => {
		const request = ctx.switchToHttp().getRequest();

		// Header có thể viết hoa / viết thường
		const tz = request.headers['x-timezone'] || request.headers['X-Timezone'];
		return typeof tz === 'string' && tz.length > 0
			? tz
			: 'UTC';
	},
);
