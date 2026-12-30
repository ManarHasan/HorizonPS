import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateLaborPolicyDto, UpsertHolidayDto } from "./dto";
import { palestinianHolidayDefaults, palestinianLaborPolicyDefaults } from "./palestinian-defaults";

export function dateOnly(value: string | Date) {
  const source = typeof value === "string" ? new Date(value) : value;
  const date = new Date(source);
  date.setHours(0, 0, 0, 0);
  return date;
}

@Injectable()
export class PoliciesService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureLaborPolicy(companyId: string) {
    const existing = await this.prisma.laborPolicy.findFirst({
      where: { companyId },
      orderBy: { effectiveFrom: "desc" }
    });
    if (existing) return existing;
    const company = await this.prisma.company.findUniqueOrThrow({ where: { id: companyId } });
    return this.prisma.laborPolicy.create({ data: palestinianLaborPolicyDefaults(company) });
  }

  async updateLaborPolicy(companyId: string, dto: UpdateLaborPolicyDto) {
    const existing = await this.ensureLaborPolicy(companyId);
    return this.prisma.laborPolicy.update({
      where: { id: existing.id },
      data: {
        ...dto,
        effectiveFrom: dto.effectiveFrom ? dateOnly(dto.effectiveFrom) : undefined
      } as Prisma.LaborPolicyUpdateInput
    });
  }

  async observedHolidayDates(companyId: string, from: Date, to: Date): Promise<Set<number>> {
    const holidays = await this.prisma.companyHoliday.findMany({
      where: {
        companyId,
        active: true,
        observed: true,
        date: { gte: dateOnly(from), lte: dateOnly(to) }
      },
      select: { date: true }
    });
    return new Set<number>(holidays.map((holiday: { date: Date }) => holiday.date.getTime()));
  }

  async listHolidays(companyId: string, year?: number) {
    return this.prisma.companyHoliday.findMany({
      where: { companyId, ...(year ? { year } : {}) },
      orderBy: [{ date: "asc" }, { nameEn: "asc" }]
    });
  }

  async createHoliday(companyId: string, dto: UpsertHolidayDto) {
    const date = dateOnly(dto.date);
    return this.prisma.companyHoliday.create({
      data: {
        companyId,
        date,
        year: date.getFullYear(),
        nameEn: dto.nameEn,
        nameAr: dto.nameAr,
        type: dto.type ?? "PUBLIC",
        observed: dto.observed ?? true,
        optional: dto.optional ?? false,
        active: dto.active ?? true,
        sourceNotes: dto.sourceNotes
      }
    });
  }

  async updateHoliday(companyId: string, id: string, dto: Partial<UpsertHolidayDto>) {
    const existing = await this.prisma.companyHoliday.findFirstOrThrow({ where: { id, companyId } });
    const date = dto.date ? dateOnly(dto.date) : existing.date;
    return this.prisma.companyHoliday.update({
      where: { id: existing.id },
      data: {
        ...dto,
        date,
        year: date.getFullYear()
      } as Prisma.CompanyHolidayUpdateInput
    });
  }

  async archiveHoliday(companyId: string, id: string) {
    const existing = await this.prisma.companyHoliday.findFirstOrThrow({ where: { id, companyId } });
    return this.prisma.companyHoliday.update({ where: { id: existing.id }, data: { active: false } });
  }

  async seedPalestinianHolidays(companyId: string, year: number, reset = false) {
    const defaults = palestinianHolidayDefaults(year);
    // Without this, a reset would delete the year's holidays and put nothing back.
    if (!defaults.length) throw new BadRequestException(`No Palestinian holiday list is available for ${year}.`);
    if (reset) {
      await this.prisma.companyHoliday.deleteMany({ where: { companyId, year } });
    }
    const results = [];
    for (const holiday of defaults) {
      results.push(await this.prisma.companyHoliday.upsert({
        where: { companyId_date_nameEn: { companyId, date: holiday.date, nameEn: holiday.nameEn } },
        update: { ...holiday, companyId },
        create: { ...holiday, companyId }
      }));
    }
    return results;
  }
}
