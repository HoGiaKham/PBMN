import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUserInfo = createParamDecorator(
  (_, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest();
    return req.user;
  },
);
