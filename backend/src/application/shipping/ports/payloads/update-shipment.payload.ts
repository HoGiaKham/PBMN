export interface UpdateShipmentPayload {
  configId: string;
  trackingCode: string;
  updateData: {
    weight?: number;
    length?: number;
    width?: number;
    height?: number;
    pickShiftDate?: string;
    note?: string;
    [key: string]: any; // Allow provider-specific fields
  };
}

