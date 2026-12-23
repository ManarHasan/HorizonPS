import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { NotificationsModule } from "../notifications/notifications.module";
import { CandidatesController } from "./candidates.controller";

@Module({
  imports: [BullModule.registerQueue({ name: "ai-candidate-review" }), NotificationsModule],
  controllers: [CandidatesController]
})
export class CandidatesModule {}
