import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { PoliciesModule } from "../policies/policies.module";
import { LeavesController } from "./leaves.controller";
import { LeaveService } from "./leave.service";

@Module({ imports: [NotificationsModule, PoliciesModule], controllers: [LeavesController], providers: [LeaveService] })
export class LeavesModule {}
