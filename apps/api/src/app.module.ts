import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerModule } from "@nestjs/throttler";
import { AiModule } from "./modules/ai/ai.module";
import { AttendanceModule } from "./modules/attendance/attendance.module";
import { AuthModule } from "./modules/auth/auth.module";
import { CandidatesModule } from "./modules/candidates/candidates.module";
import { CompaniesModule } from "./modules/companies/companies.module";
import { EmployeesModule } from "./modules/employees/employees.module";
import { FilesModule } from "./modules/files/files.module";
import { HealthModule } from "./modules/health/health.module";
import { ImplementationModule } from "./modules/implementation/implementation.module";
import { JobsModule } from "./modules/jobs/jobs.module";
import { LeavesModule } from "./modules/leaves/leaves.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { PayrollModule } from "./modules/payroll/payroll.module";
import { PoliciesModule } from "./modules/policies/policies.module";
import { PlatformAdminModule } from "./modules/platform-admin/platform-admin.module";
import { PrismaModule } from "./modules/prisma/prisma.module";
import { ReportsModule } from "./modules/reports/reports.module";
import { SupportModule } from "./modules/support/support.module";
import { WhatsAppModule } from "./modules/whatsapp/whatsapp.module";
import { validateEnv } from "./shared/env";
import { JwtAuthGuard } from "./shared/jwt-auth.guard";
import { RolesGuard } from "./shared/roles.guard";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: { url: config.getOrThrow<string>("REDIS_URL") }
      })
    }),
    PrismaModule,
    HealthModule,
    AuthModule,
    PlatformAdminModule,
    CompaniesModule,
    EmployeesModule,
    FilesModule,
    ImplementationModule,
    AttendanceModule,
    LeavesModule,
    JobsModule,
    CandidatesModule,
    AiModule,
    NotificationsModule,
    PayrollModule,
    PoliciesModule,
    ReportsModule,
    SupportModule,
    WhatsAppModule
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard }
  ]
})
export class AppModule {}
