import { Workflow } from "src/domains/workflow/entities/workflow.entity";
import {
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { AdChannel } from "./ad-channel.entity";

@Entity("ad_channel_workflows")
@Unique(["adChannel", "workflow"])
export class AdChannelWorkflow {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => AdChannel, { onDelete: "CASCADE" })
  adChannel: AdChannel;

  @ManyToOne(() => Workflow, { onDelete: "CASCADE" })
  workflow: Workflow;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
