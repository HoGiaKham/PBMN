import { PartialType } from "@nestjs/mapped-types";
import { CreateTelesalesActionDto } from "./create-telesales-action.dto";

export class UpdateTelesalesActionDto extends PartialType(
  CreateTelesalesActionDto,
) {}


