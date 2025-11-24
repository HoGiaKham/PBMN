import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TelesalesFlowAssignmentController } from "./telesales-flow-assignment.controller";
import { TelesalesFlowAssignmentService } from "./telesales-flow-assignment.service";
import { TelesalesFlowAssignmentEntity } from "./entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentChannelEntity } from "./entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentGroupEntity } from "./entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentUserEntity } from "./entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentProductEntity } from "./entities/telesales-flow-assignment-product.entity";
import { Channel } from "../channels/entities/channel.entity";
import { UserGroupEntity } from "../user-groups/entities/user-group.entity";
import { UserGroupMemberEntity } from "../user-groups/entities/user-group-member.entity";
import { User } from "../users/entities/user.entity";
import { ProductEntity } from "../products/entities/product.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TelesalesFlowAssignmentEntity,
      TelesalesFlowAssignmentChannelEntity,
      TelesalesFlowAssignmentGroupEntity,
      TelesalesFlowAssignmentUserEntity,
      TelesalesFlowAssignmentProductEntity,
      Channel,
      UserGroupEntity,
      UserGroupMemberEntity,
      User,
      ProductEntity,
    ]),
  ],
  controllers: [TelesalesFlowAssignmentController],
  providers: [TelesalesFlowAssignmentService],
  exports: [TelesalesFlowAssignmentService],
})
export class TelesalesFlowAssignmentModule {}

