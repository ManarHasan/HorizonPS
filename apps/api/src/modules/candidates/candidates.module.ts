import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { CandidatesController } from "./candidates.controller";

@Module({
  imports: [NotificationsModule],
  controllers: [CandidatesController]
})
export class CandidatesModule {}
