import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"

export interface IntegrationOption {
  id: string
  name: string
  initials: string
  logo: string
  description: string
  tags: string[]
  provider: IntegrationProvider
}

