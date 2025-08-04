// current-user-id.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUserId = createParamDecorator(
	(_, ctx: ExecutionContext) => {
		const req = ctx.switchToHttp().getRequest();
		return req.user?.id;
	}
);
