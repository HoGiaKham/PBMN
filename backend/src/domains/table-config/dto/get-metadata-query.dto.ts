import { Transform } from "class-transformer";
import { IsEnum, IsOptional } from "class-validator";
import { DataSource } from "../enums";

export class GetMetadataQueryDto {
  @IsOptional()
  @Transform(({ value }) => value !== "false")
  withColumns?: boolean = true;

  @IsOptional()
  @Transform(({ value }) =>
    value === undefined ? undefined : value === "true",
  )
  enable?: boolean;

  @IsOptional()
  @Transform(({ value }) =>
    value === undefined ? undefined : value === "true",
  )
  enableWorkflow?: boolean;

  @IsOptional()
  @IsEnum(DataSource, { each: true })
  @Transform(({ value }) => {
    if (!value) return undefined;

    console.log(value);

    // case 1: ?sources=campaigns&sources=insights → Nest sẽ đưa vào array sẵn
    if (Array.isArray(value)) return value;

    // case 2: ?sources=["campaigns","insights"]
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
      return [parsed];
    } catch {
      // case 3: ?sources=campaigns,insights
      return value.split(",").map((v: string) => v.trim());
    }
  })
  sources?: DataSource[];
}
