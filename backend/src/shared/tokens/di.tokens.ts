export const MINIO_CLIENT = Symbol("MINIO_CLIENT");

export const REDIS_CACHE = Symbol("REDIS_CACHE");
export const REDIS_QUEUE_MAIN = Symbol("REDIS_QUEUE_MAIN");
export const REDIS_PUBSUB = Symbol("REDIS_PUBSUB");
export const REDIS_WEBHOOK = Symbol("REDIS_WEBHOOK");
export const QuickReplyTemplateRepositoryToken = Symbol(
  "IQuickReplyTemplateRepository",
);

export const QuickReplyTemplateTopicRepositoryToken = Symbol(
  "IQuickReplyTemplateTopicRepository",
);

export const MessageRepositoryToken = Symbol("IMessageRepository");

export const ConversationCommentRepositoryToken = Symbol(
  "IConversationCommentRepository",
);

export const TagRepositoryToken = Symbol("ITagRepository");

export const ConversationTagPivotRepositoryToken = Symbol(
  "IConversationTagPivotRepository",
);

export const ConversationRepositoryToken = Symbol("IConversationRepository");

export const ChannelSyncLogRepositoryToken = Symbol("ChannelSyncLogRepository");

export const AccountAdChannelRepositoryToken = Symbol(
  "IAccountAdChannelRepository",
);

export const AdChannelRepositoryToken = Symbol("IAdChannelRepository");

export const ProductRepositoryToken = Symbol("IProductRepository");

export const ProductCategoryRepositoryToken = Symbol(
  "IProductCategoryRepository",
);

export const ProductAttributeRepositoryToken = Symbol(
  "IProductAttributeRepository",
);

export const ProductVariantRepositoryToken = Symbol(
  "IProductVariantRepository",
);

export const ProductAccessoryRepositoryToken = Symbol(
  "IProductAccessoryRepository",
);

export const TelesalesTaskRepositoryToken = Symbol("ITelesalesTaskRepository");

export const TelesalesTaskActivityRepositoryToken = Symbol(
  "ITelesalesTaskActivityRepository",
);

export const TelesalesTaskLogRepositoryToken = Symbol(
  "ITelesalesTaskLogRepository",
);

export const TelesalesTaskStatusRepositoryToken = Symbol(
  "ITelesalesTaskStatusRepository",
);

export const TelesalesTaskActionRepositoryToken = Symbol(
  "ITelesalesTaskActionRepository",
);

export const UserGroupRepositoryToken = Symbol("IUserGroupRepository");

export const UserGroupMemberRepositoryToken = Symbol(
  "IUserGroupMemberRepository",
);

export const UserGroupPermissionRepositoryToken = Symbol(
  "IUserGroupPermissionRepository",
);

export const UserGroupLogRepositoryToken = Symbol("IUserGroupLogRepository");

export const UserRepositoryToken = Symbol("IUserRepository");

export const OrderRepositoryToken = Symbol("IOrderRepository");

export const OrderItemRepositoryToken = Symbol("IOrderItemRepository");

// New tokens added for integration-config and order-shipment modules
export const IntegrationConfigRepositoryToken = Symbol(
  "IIntegrationConfigRepository",
);
export const OrderShipmentRepositoryToken = Symbol("IOrderShipmentRepository");
export const OrderShipmentHistoryRepositoryToken = Symbol(
  "IOrderShipmentHistoryRepository",
);
export const OrderHistoryRepositoryToken = Symbol("IOrderHistoryRepository");
export const CustomerRepositoryToken = Symbol("ICustomerRepository");

// Address module tokens
export const ProvinceRepositoryToken = Symbol("IProvinceRepository");
export const DistrictRepositoryToken = Symbol("IDistrictRepository");
export const WardRepositoryToken = Symbol("IWardRepository");
export const AddressMappingRepositoryToken = Symbol(
  "IAddressMappingRepository",
);

export const TelesalesFlowAssignmentRepositoryToken = Symbol(
  "ITelesalesFlowAssignmentRepository",
);

export const EmployeeRepositoryToken = Symbol("IEmployeeRepository");

export const EmployeeFlowCommissionRepositoryToken = Symbol(
  "IEmployeeFlowCommissionRepository",
);

export const WarehouseRepositoryToken = Symbol("IWarehouseRepository");
export const InventoryStockRepositoryToken = Symbol("IInventoryStockRepository");