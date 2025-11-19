import { PartialType } from "@nestjs/mapped-types";
import { CreateTelesalesTaskActionDto } from "./create-telesales-task-action.dto";

export class UpdateTelesalesTaskActionDto extends PartialType(
  CreateTelesalesTaskActionDto,
) {}

