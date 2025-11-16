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

export interface Phone {
  internationalNumber: string // Số điện thoại quốc tế (ví dụ: "+84")
  formattedNumber: string // Số điện thoại đã format (ví dụ: "098888...")
}

export interface Customer extends IdentifiableEntity, TimestampedEntity {
  name: string
  source: CustomerSource
  type: CustomerType
  status: CustomerStatus
  psid?: string
  email?: string
  phones?: Phone[]
  addresses?: Address[]
  notes?: string
}

export interface CreateCustomerDto {
  name: string
  source?: CustomerSource
  type?: CustomerType
  status?: CustomerStatus
  psid?: string
  email?: string
  phones?: Phone[]
  addresses?: Address[]
  notes?: string
}

export type UpdateCustomerDto = Partial<CreateCustomerDto>
