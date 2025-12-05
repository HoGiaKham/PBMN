export * from "./types/customer.types"
export {
  getAllCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  lookupCustomer,
  type LookupCustomerParams,
} from "./services/customer-service"
export type { GetAllCustomersParams } from "./services/customer-service"
export {
  CustomerSource,
  CustomerType,
  CustomerStatus,
  CUSTOMER_SOURCE_CONFIG,
  CUSTOMER_TYPE_CONFIG,
  CUSTOMER_STATUS_CONFIG,
} from "@/lib/shared/enums/customer.enums"
