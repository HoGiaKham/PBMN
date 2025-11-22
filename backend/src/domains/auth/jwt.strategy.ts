import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Request } from "express";
import { ExtractJwt, Strategy } from "passport-jwt";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => {
          return req.cookies?.["auth_token"];
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>("JWT_SECRET") || "default_secret",
    });
  }

  async validate(payload: any) {
    if (!payload || !payload.sub) {
      throw new UnauthorizedException("Invalid token payload");
    }
    
    // JWT payload contains: sub, username, fullName, roles, permissions
    const { sub, username, fullName, roles, permissions, exp, iat } = payload;
    return { 
      id: sub, 
      username, 
      fullName,
      roles: roles || [],
      permissions: permissions || [],
      exp, 
      iat 
    };
  }
}
