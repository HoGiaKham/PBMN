import { CustomerSource, CustomerType, CustomerStatus } from "@/lib/shared/enums/customer.enums"

export interface Address {
  street1?: string
  street2?: string
  city?: string
  state?: string
  postalCode?: string
  country?: string
  isDefault?: boolean
}

export interface Customer {
  id: string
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
  createdAt: string
  updatedAt: string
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

export interface UpdateCustomerDto extends Partial<CreateCustomerDto> {}

