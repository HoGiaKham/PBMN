import { DataSource } from "../enums";

export interface MetadataOptions {
  withColumns?: boolean;
  enable?: boolean;
  enableWorkflow?: boolean;
  sources?: DataSource[];
}
