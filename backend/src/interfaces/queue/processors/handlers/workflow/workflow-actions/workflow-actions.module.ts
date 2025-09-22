import { Module } from "@nestjs/common";
import { FacebookAdActionModule } from "src/domains/facebook-domain/facebook-ad-action/facebook-ad-action.module";
import { FacebookAdsModule } from "src/domains/facebook-domain/facebook-ads/facebook-ads.module";
import { ActionExecutorRegistry } from "./action-executor.registry";
import { CreateNewAdExecutor } from "./create-new-ad.executor";
import { PauseAdExecutor } from "./pause-ad.executor";

@Module({
  imports: [FacebookAdsModule, FacebookAdActionModule],
  providers: [CreateNewAdExecutor, PauseAdExecutor, ActionExecutorRegistry],
  exports: [ActionExecutorRegistry],
})
export class WorkflowActionsModule {}
