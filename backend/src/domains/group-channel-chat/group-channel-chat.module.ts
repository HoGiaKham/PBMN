import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { GroupChannelChat } from "./domain/entities/group-channel-chat.entity";
import { GroupChannelChatController } from "./interface/controllers/group-channel-chat.controller";
import { Channel } from "../channels/domain/entities/channel.entity";
import { CreateGroupUseCase } from "./application/use-cases/create-group.usecase";
import { GetGroupsUseCase } from "./application/use-cases/get-groups.usecase";
import { GetGroupDetailUseCase } from "./application/use-cases/get-group-detail.usecase";
import { AddChannelsToGroupUseCase } from "./application/use-cases/add-channels-to-group.usecase";
import { RemoveChannelsFromGroupUseCase } from "./application/use-cases/remove-channels-from-group.usecase";
import { UpdateGroupUseCase } from "./application/use-cases/update-group.usecase";
import { DeleteGroupUseCase } from "./application/use-cases/delete-group.usecase";
import { RemoveChannelsFromAllGroupsUseCase } from "./application/use-cases/remove-channels-from-all-groups.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([Channel, GroupChannelChat])],
  providers: [
    CreateGroupUseCase,
    GetGroupsUseCase,
    GetGroupDetailUseCase,
    AddChannelsToGroupUseCase,
    RemoveChannelsFromGroupUseCase,
    UpdateGroupUseCase,
    DeleteGroupUseCase,
    RemoveChannelsFromAllGroupsUseCase,
  ],
  controllers: [GroupChannelChatController],
  exports: [
    CreateGroupUseCase,
    GetGroupsUseCase,
    GetGroupDetailUseCase,
    AddChannelsToGroupUseCase,
    RemoveChannelsFromGroupUseCase,
    UpdateGroupUseCase,
    DeleteGroupUseCase,
    RemoveChannelsFromAllGroupsUseCase,
  ],
})
export class GroupChannelChatModule {}
