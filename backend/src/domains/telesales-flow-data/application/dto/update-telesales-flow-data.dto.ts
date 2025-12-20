import { PartialType } from "@nestjs/mapped-types";
import { CreateTelesalesFlowDataDto } from "./create-telesales-flow-data.dto";

export class UpdateTelesalesFlowDataDto extends PartialType(CreateTelesalesFlowDataDto) {}


