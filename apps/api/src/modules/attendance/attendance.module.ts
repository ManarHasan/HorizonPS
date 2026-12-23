import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { PoliciesModule } from "../policies/policies.module";
import { AttendanceController } from "./attendance.controller";
import { AttendanceService } from "./attendance.service";

@Module({ imports: [NotificationsModule, PoliciesModule], controllers: [AttendanceController], providers: [AttendanceService] })
export class AttendanceModule {}
