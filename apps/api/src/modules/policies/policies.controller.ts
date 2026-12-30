import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { Type } from "class-transformer";
import { IsInt, IsOptional, Max, Min } from "class-validator";
import { Prisma, UserRole } from "@prisma/client";
import { calendarDate } from "../../shared/calendar-date";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Roles } from "../../shared/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { SeedHolidaysDto, UpdateLaborPolicyDto, UpsertHolidayDto } from "./dto";
import { PoliciesService } from "./policies.service";

export class HolidayQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2020)
  @Max(2100)
  year?: number;
}

const holidayResponse = <T extends { date: Date }>(holiday: T) => ({ ...holiday, date: calendarDate(holiday.date) });
const laborPolicyResponse = <T extends { effectiveFrom: Date }>(policy: T) => ({ ...policy, effectiveFrom: calendarDate(policy.effectiveFrom) });

@Controller("policies")
@Roles(UserRole.OWNER, UserRole.HR_ADMIN)
export class PoliciesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policies: PoliciesService
  ) {}

  @Get("labor")
  async getLaborPolicy(@CurrentUser() user: RequestUser) {
    return { data: laborPolicyResponse(await this.policies.ensureLaborPolicy(user.companyId!)) };
  }

  @Patch("labor")
  async updateLaborPolicy(@CurrentUser() user: RequestUser, @Body() dto: UpdateLaborPolicyDto) {
    const before = await this.policies.ensureLaborPolicy(user.companyId!);
    const policy = await this.policies.updateLaborPolicy(user.companyId!, dto);
    await this.audit(user, "LABOR_POLICY_UPDATED", "LaborPolicy", policy.id, { before, after: policy });
    return { data: laborPolicyResponse(policy) };
  }

  @Get("holidays")
  async listHolidays(@CurrentUser() user: RequestUser, @Query() query: HolidayQueryDto) {
    return { data: (await this.policies.listHolidays(user.companyId!, query.year)).map(holidayResponse) };
  }

  @Post("holidays")
  async createHoliday(@CurrentUser() user: RequestUser, @Body() dto: UpsertHolidayDto) {
    const holiday = await this.policies.createHoliday(user.companyId!, dto);
    await this.audit(user, "HOLIDAY_CREATED", "CompanyHoliday", holiday.id, { after: holiday });
    return { data: holidayResponse(holiday) };
  }

  @Patch("holidays/:id")
  async updateHoliday(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpsertHolidayDto) {
    const before = await this.prisma.companyHoliday.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    const holiday = await this.policies.updateHoliday(user.companyId!, id, dto);
    await this.audit(user, "HOLIDAY_UPDATED", "CompanyHoliday", holiday.id, { before, after: holiday });
    return { data: holidayResponse(holiday) };
  }

  @Patch("holidays/:id/archive")
  async archiveHoliday(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    const before = await this.prisma.companyHoliday.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    const holiday = await this.policies.archiveHoliday(user.companyId!, id);
    await this.audit(user, "HOLIDAY_ARCHIVED", "CompanyHoliday", holiday.id, { before, after: holiday });
    return { data: holidayResponse(holiday) };
  }

  @Post("holidays/seed-palestinian")
  async seedPalestinianHolidays(@CurrentUser() user: RequestUser, @Body() dto: SeedHolidaysDto) {
    const holidays = await this.policies.seedPalestinianHolidays(user.companyId!, dto.year, dto.reset ?? false);
    await this.audit(user, "PALESTINIAN_HOLIDAYS_SEEDED", "CompanyHoliday", null, { year: dto.year, reset: dto.reset ?? false, count: holidays.length });
    return { data: holidays.map(holidayResponse) };
  }

  private async audit(user: RequestUser, action: string, entityType: string, entityId: string | null, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({
      data: { companyId: user.companyId, actorUserId: user.id, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined }
    });
  }
}
