import { DataSourceEnum } from "@/lib/shared/enums"

export interface MetadataOptions {
  withColumns?: boolean
  sources?: DataSourceEnum[]
  enable?: boolean
  enableWorkflow?: boolean
}
