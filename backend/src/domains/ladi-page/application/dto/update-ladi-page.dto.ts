import { PartialType } from "@nestjs/mapped-types";
import { CreateLadiPageDto } from "./create-ladi-page.dto";

export class UpdateLadiPageDto extends PartialType(CreateLadiPageDto) {}

