import { Injectable } from "@nestjs/common";
import * as bcrypt from "bcryptjs";

@Injectable()
export class ValidatePasswordUseCase {
  async execute(
    inputPassword: string,
    hashed: string,
  ): Promise<boolean> {
    return bcrypt.compare(inputPassword, hashed);
  }
}

