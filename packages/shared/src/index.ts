export const userRoles = [
  "PLATFORM_ADMIN",
  "OWNER",
  "HR_ADMIN",
  "MANAGER",
  "EMPLOYEE"
] as const;

export type UserRole = (typeof userRoles)[number];

export const companyStatuses = ["ACTIVE", "SUSPENDED", "PILOT", "INACTIVE"] as const;
export type CompanyStatus = (typeof companyStatuses)[number];

export const userStatuses = ["INVITED", "ACTIVE", "DISABLED"] as const;
export type UserStatus = (typeof userStatuses)[number];

export const employmentStatuses = ["ACTIVE", "INACTIVE", "ON_LEAVE", "TERMINATED"] as const;
export type EmploymentStatus = (typeof employmentStatuses)[number];

export const attendanceStatuses = [
  "PRESENT",
  "LATE",
  "ABSENT",
  "ON_LEAVE",
  "MISSING_CHECKOUT",
  "WEEKEND"
] as const;
export type AttendanceStatus = (typeof attendanceStatuses)[number];

export const leaveStatuses = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const;
export type LeaveStatus = (typeof leaveStatuses)[number];

export const jobStatuses = ["DRAFT", "PUBLISHED", "CLOSED"] as const;
export type JobStatus = (typeof jobStatuses)[number];

export const candidateStages = [
  "APPLIED",
  "AI_REVIEWED",
  "SHORTLISTED",
  "PHONE_SCREEN",
  "TECHNICAL_INTERVIEW",
  "FINAL_INTERVIEW",
  "OFFER",
  "HIRED",
  "REJECTED"
] as const;
export type CandidateStage = (typeof candidateStages)[number];

export const protectedTraitTopics = [
  "gender",
  "religion",
  "familyName",
  "politicalBackground",
  "maritalStatus",
  "pregnancy",
  "disability",
  "age",
  "address",
  "nationality"
] as const;

export interface ApiErrorShape {
  message: string;
  code: string;
  requestId?: string;
  fieldErrors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CurrentUser {
  id: string;
  companyId: string | null;
  employeeId: string | null;
  name: string;
  email: string;
  role: UserRole;
}

export function canAccessCompanyAdmin(role: UserRole) {
  return role === "OWNER" || role === "HR_ADMIN" || role === "MANAGER";
}

export function canAccessPlatformAdmin(role: UserRole) {
  return role === "PLATFORM_ADMIN";
}
