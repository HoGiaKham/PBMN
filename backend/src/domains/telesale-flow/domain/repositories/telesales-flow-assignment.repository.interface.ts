import { TelesalesFlowAssignmentEntity } from "../../entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentChannelEntity } from "../../entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../../entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentUserEntity } from "../../entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentProductEntity } from "../../entities/telesales-flow-assignment-product.entity";

export interface ITelesalesFlowAssignmentRepository {
  findAll(): Promise<TelesalesFlowAssignmentEntity[]>;
  findById(id: string): Promise<TelesalesFlowAssignmentEntity | null>;
  create(
    data: Partial<TelesalesFlowAssignmentEntity>,
  ): Promise<TelesalesFlowAssignmentEntity>;
  update(
    id: string,
    data: Partial<TelesalesFlowAssignmentEntity>,
  ): Promise<TelesalesFlowAssignmentEntity>;
  delete(id: string): Promise<void>;
  findFlowByChannelId(
    channelId: string,
  ): Promise<TelesalesFlowAssignmentEntity | null>;
}

export interface ITelesalesFlowAssignmentChannelRepository {
  findByFlowId(flowId: string): Promise<TelesalesFlowAssignmentChannelEntity[]>;
  findByChannelId(
    channelId: string,
    excludeFlowId?: string,
  ): Promise<TelesalesFlowAssignmentChannelEntity[]>;
  findAll(): Promise<TelesalesFlowAssignmentChannelEntity[]>;
  create(
    data: Partial<TelesalesFlowAssignmentChannelEntity>,
  ): Promise<TelesalesFlowAssignmentChannelEntity>;
  createMany(
    data: Partial<TelesalesFlowAssignmentChannelEntity>[],
  ): Promise<TelesalesFlowAssignmentChannelEntity[]>;
  deleteByFlowId(flowId: string): Promise<void>;
}

export interface ITelesalesFlowAssignmentGroupRepository {
  findByFlowId(flowId: string): Promise<TelesalesFlowAssignmentGroupEntity[]>;
  create(
    data: Partial<TelesalesFlowAssignmentGroupEntity>,
  ): Promise<TelesalesFlowAssignmentGroupEntity>;
  createMany(
    data: Partial<TelesalesFlowAssignmentGroupEntity>[],
  ): Promise<TelesalesFlowAssignmentGroupEntity[]>;
  deleteByFlowId(flowId: string): Promise<void>;
}

export interface ITelesalesFlowAssignmentUserRepository {
  findByFlowId(flowId: string): Promise<TelesalesFlowAssignmentUserEntity[]>;
  findByFlowIdAndUserIds(
    flowId: string,
    userIds: string[],
  ): Promise<TelesalesFlowAssignmentUserEntity[]>;
  findByFlowIds(
    flowIds: string[],
  ): Promise<TelesalesFlowAssignmentUserEntity[]>;
  findOne(
    flowId: string,
    userId: string,
  ): Promise<TelesalesFlowAssignmentUserEntity | null>;
  create(
    data: Partial<TelesalesFlowAssignmentUserEntity>,
  ): Promise<TelesalesFlowAssignmentUserEntity>;
  createMany(
    data: Partial<TelesalesFlowAssignmentUserEntity>[],
  ): Promise<TelesalesFlowAssignmentUserEntity[]>;
  update(
    entity: TelesalesFlowAssignmentUserEntity,
  ): Promise<TelesalesFlowAssignmentUserEntity>;
  delete(entities: TelesalesFlowAssignmentUserEntity[]): Promise<void>;
}

export interface ITelesalesFlowAssignmentProductRepository {
  findByFlowId(flowId: string): Promise<TelesalesFlowAssignmentProductEntity[]>;
  findByFlowIds(
    flowIds: string[],
  ): Promise<TelesalesFlowAssignmentProductEntity[]>;
  create(
    data: Partial<TelesalesFlowAssignmentProductEntity>,
  ): Promise<TelesalesFlowAssignmentProductEntity>;
  createMany(
    data: Partial<TelesalesFlowAssignmentProductEntity>[],
  ): Promise<TelesalesFlowAssignmentProductEntity[]>;
  deleteByFlowId(flowId: string): Promise<void>;
}
