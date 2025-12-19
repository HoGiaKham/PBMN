import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { FindUserByUsernameUseCase } from "../users/application/use-cases/find-user-by-username.usecase";
import { FindUserByIdUseCase } from "../users/application/use-cases/find-user-by-id.usecase";
import { ValidatePasswordUseCase } from "../users/application/use-cases/validate-password.usecase";
import { LoginDto } from "./dto/login.dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly findUserByUsernameUseCase: FindUserByUsernameUseCase,
    private readonly findUserByIdUseCase: FindUserByIdUseCase,
    private readonly validatePasswordUseCase: ValidatePasswordUseCase,
    private jwtService: JwtService,
  ) {}

  /**
   * Validates user credentials and returns a JWT token if successful.
   * @param loginDto - The login data transfer object containing username and password.
   * @returns An object containing the JWT access token and user information.
   * @throws UnauthorizedException if the credentials are invalid.
   */
  async login(loginDto: LoginDto) {
    const user = await this.findUserByUsernameUseCase.execute(
      loginDto.username,
    );

    if (!user || !user.isActive) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const passwordValid = await this.validatePasswordUseCase.execute(
      loginDto.password,
      user.password,
    );

    if (!passwordValid) {
      throw new UnauthorizedException("Invalid credentials");
    }

    // Load user with roles and permissions for JWT payload
    const userWithRoles = await this.findUserByIdUseCase.execute(user.id);
    if (!userWithRoles) {
      throw new UnauthorizedException("User not found");
    }

    // Extract roles and permissions
    const roles = userWithRoles.roles.map((r) => r.name);
    const allPermissions = userWithRoles.roles.flatMap((r) =>
      r.permissions.map((p) => p.action),
    );
    // Remove duplicate permissions
    const uniquePermissions = Array.from(new Set(allPermissions));

    // JWT payload includes all necessary info for frontend and middleware
    const payload = {
      sub: user.id,
      username: user.username,
      fullName: userWithRoles.fullName,
      roles: roles,
      permissions: uniquePermissions,
    };
    const access_token = this.jwtService.sign(payload);
    return { access_token };
  }

  async getProfile(userId: string) {
    const user = await this.findUserByIdUseCase.execute(userId);

    if (!user) {
      throw new UnauthorizedException("User not found");
    }

    // Extract permissions from all roles and remove duplicates
    const allPermissions = user.roles.flatMap((r) =>
      r.permissions.map((p) => p.action),
    );
    // Remove duplicate permissions using Set
    const uniquePermissions = Array.from(new Set(allPermissions));

    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      roles: user.roles.map((r) => r.name),
      permissions: uniquePermissions,
    };
  }
}
