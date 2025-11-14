import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { UsersService } from "../users/users.service";
import { LoginDto } from "./dto/login.dto";

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,            
  ) {}

  /**
   * Validates user credentials and returns a JWT token if successful.
   * @param loginDto - The login data transfer object containing username and password.
   * @returns An object containing the JWT access token and user information.
   * @throws UnauthorizedException if the credentials are invalid.
   */
  async login(loginDto: LoginDto) {
    const user = await this.usersService.findByUsername(loginDto.username);
    if (
      !user ||
      !user.isActive ||
      !(await this.usersService.validatePassword(
        loginDto.password,
        user.password,
      ))
    ) {
      throw new UnauthorizedException("Invalid credentials");
    }

    // Load user with roles and permissions for JWT payload
    const userWithRoles = await this.usersService.findOne(user.id);
    if (!userWithRoles) {
      throw new UnauthorizedException("User not found");
    }

    // Extract permissions from roles
    const permissions = userWithRoles.roles.flatMap((r) =>
      r.permissions.map((p) => p.action),
    );

    const payload = {
      sub: user.id,
      username: user.username,
      permissions,
    };
    const access_token = this.jwtService.sign(payload);

    return { access_token };
  }

  async getProfile(userId: string) {
    const user = await this.usersService.findOne(userId);

    if (!user) {
      throw new UnauthorizedException("User not found");
    }

    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      roles: user.roles.map((r) => r.name),
      permissions: user.roles.flatMap((r) =>
        r.permissions.map((p) => p.action),
      ),
    };
  }
}
