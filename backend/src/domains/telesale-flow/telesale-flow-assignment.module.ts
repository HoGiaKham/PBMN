import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TelesaleFlowAssignmentController } from "./telesale-flow-assignment.controller";
import { TelesaleFlowAssignmentService } from "./telesale-flow-assignment.service";
import { TelesaleFlowAssignmentEntity } from "./entities/telesale-flow-assignment.entity";
import { TelesaleFlowAssignmentChannelEntity } from "./entities/telesale-flow-assignment-channel.entity";
import { TelesaleFlowAssignmentGroupEntity } from "./entities/telesale-flow-assignment-group.entity";
import { TelesaleFlowAssignmentUserEntity } from "./entities/telesale-flow-assignment-user.entity";
import { Channel } from "../channels/entities/channel.entity";
import { UserGroupEntity } from "../user-groups/entities/user-group.entity";
import { UserGroupMemberEntity } from "../user-groups/entities/user-group-member.entity";
import { User } from "../users/entities/user.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TelesaleFlowAssignmentEntity,
      TelesaleFlowAssignmentChannelEntity,
      TelesaleFlowAssignmentGroupEntity,
      TelesaleFlowAssignmentUserEntity,
      Channel,
      UserGroupEntity,
      UserGroupMemberEntity,
      User,
    ]),
  ],
  controllers: [TelesaleFlowAssignmentController],
  providers: [TelesaleFlowAssignmentService],
  exports: [TelesaleFlowAssignmentService],
})
export class TelesaleFlowAssignmentModule {}

