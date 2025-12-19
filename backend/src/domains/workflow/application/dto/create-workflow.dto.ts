import {
  DevicePlatform,
  Gender,
} from "src/domains/facebook-domain/facebook/types";
import { ScheduleType } from "../../types/enums";

export class CreateOrUpdateWorkflowDto {
  id?: string;
  name: string;
  scheduleType: ScheduleType;
  time: string;
  nodes: any[];
  edges: any[];
  metadata?: {
    nodes: any;
    edges: any;
    keys: any;
    fields: any;

    workflowType?: WorkflowTypeEnum;
    facebookAdsConfig?: FacebookAdsConfig;
  };
  isRunning: boolean;
}

export enum WorkflowTypeEnum {
  FACEBOOK_ADS = "facebook_ads",
}

export interface FacebookAdsConfig {
  selectedDevice?: DevicePlatform;
  timeStart?: string;
  genders?: Gender[];
  ageMinFrom?: number;
  ageMinTo?: number;
  ageMaxFrom?: number;
  ageMaxTo?: number;
  budgetFrom?: number;
  budgetTo?: number;
  adset?: any;
}
