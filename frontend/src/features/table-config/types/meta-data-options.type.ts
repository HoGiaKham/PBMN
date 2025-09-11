import { DataSource } from "./column"

export interface MetadataOptions {
  withColumns?: boolean
  sources?: DataSource[]
  enable?: boolean
  enableWorkflow?: boolean
}
