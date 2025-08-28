import { IsNotEmpty, MinLength } from "class-validator";

export class LoginDto {
  @IsNotEmpty()
  username: string;

  @IsNotEmpty()
  @MinLength(1)
  password: string;
}
