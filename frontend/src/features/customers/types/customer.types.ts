import { CustomerSource, CustomerType, CustomerStatus } from "@/lib/shared/enums/customer.enums"
import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface Address {
  street1?: string
  street2?: string
  city?: string
  state?: string
  postalCode?: string
  country?: string
  isDefault?: boolean
}

export interface Customer extends IdentifiableEntity, TimestampedEntity {
  name: string
  source: CustomerSource
  type: CustomerType
  status: CustomerStatus
  psid?: string
  zaloId?: string
  email?: string
  phones?: string[]
  addresses?: Address[]
  notes?: string
}

export interface CreateCustomerDto {
  name: string
  source?: CustomerSource
  type?: CustomerType
  status?: CustomerStatus
  psid?: string
  zaloId?: string
  email?: string
  phones?: string[]
  addresses?: Address[]
  notes?: string
}

export type UpdateCustomerDto = Partial<CreateCustomerDto>
