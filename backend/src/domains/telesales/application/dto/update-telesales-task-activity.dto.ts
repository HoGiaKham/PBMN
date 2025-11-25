export interface UpdateTelesalesTaskActivityItemDto {
  id: string;
  fromStatusId?: string | null;
  toStatusId?: string;
  actionId?: string;
  isActive?: boolean;
  metadata?: Record<string, any>;
}
