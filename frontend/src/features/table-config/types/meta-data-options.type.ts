import { DataSource } from "@/lib/shared/enums"

export interface MetadataOptions {
  withColumns?: boolean
  sources?: DataSource[]
  enable?: boolean
  enableWorkflow?: boolean
}
