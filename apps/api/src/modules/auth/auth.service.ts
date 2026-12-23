import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { AuthTokenType, Prisma, UserRole, UserStatus } from "@prisma/client";
import { compare, hash } from "bcryptjs";
import { RequestUser } from "../../shared/current-user";
import { PrismaService } from "../prisma/prisma.service";
import { AuthDeliveryService } from "./auth-delivery.service";
import { AcceptInviteDto, CompletePasswordResetDto, CreateInviteDto, LoginDto, RequestPasswordResetDto } from "./dto";
import { createOpaqueToken, daysFromNow, hashOpaqueToken, minutesFromNow } from "./token-utils";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly delivery: AuthDeliveryService
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { company: true, employee: true }
    });
    if (!user) {
      await this.audit(null, null, "LOGIN_FAILED", "User", undefined, { email: dto.email.toLowerCase(), reason: "not_found" });
      throw new UnauthorizedException("Invalid email or password.");
    }
    if (user.status !== UserStatus.ACTIVE) {
      await this.audit(user.companyId, user.id, "LOGIN_BLOCKED", "User", user.id, { status: user.status });
      throw new UnauthorizedException("Invalid email or password.");
    }

    const valid = await compare(dto.password, user.passwordHash);
    if (!valid) {
      await this.audit(user.companyId, user.id, "LOGIN_FAILED", "User", user.id, { reason: "invalid_password" });
      throw new UnauthorizedException("Invalid email or password.");
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    const currentUser = this.toCurrentUser(user);
    const refresh = await this.createAuthToken(user.id, user.companyId, AuthTokenType.REFRESH, daysFromNow(7));
    await this.audit(user.companyId, user.id, "LOGIN_SUCCESS", "User", user.id);

    return {
      user: currentUser,
      accessToken: await this.jwt.signAsync(currentUser, {
        secret: this.config.getOrThrow<string>("JWT_ACCESS_SECRET"),
        expiresIn: this.config.getOrThrow<string>("JWT_ACCESS_TTL") as never
      }),
      refreshToken: refresh.token
    };
  }

  async refresh(token: string | undefined) {
    if (!token) throw new UnauthorizedException("Missing refresh token.");
    const tokenHash = hashOpaqueToken(token);
    const existing = await this.prisma.authToken.findUnique({
      where: { tokenHash },
      include: { user: true }
    });
    if (!existing || existing.type !== AuthTokenType.REFRESH || existing.consumedAt || existing.revokedAt || existing.expiresAt <= new Date()) {
      throw new UnauthorizedException("Invalid refresh token.");
    }
    if (existing.user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException("Invalid refresh token.");
    }

    await this.prisma.authToken.update({
      where: { id: existing.id },
      data: { consumedAt: new Date(), revokedAt: new Date() }
    });
    const rotated = await this.createAuthToken(existing.user.id, existing.user.companyId, AuthTokenType.REFRESH, daysFromNow(7));
    const currentUser = this.toCurrentUser(existing.user);
    await this.audit(existing.user.companyId, existing.user.id, "REFRESH_ROTATED", "AuthToken", existing.id);
    return {
      user: currentUser,
      accessToken: await this.jwt.signAsync(currentUser, {
        secret: this.config.getOrThrow<string>("JWT_ACCESS_SECRET"),
        expiresIn: this.config.getOrThrow<string>("JWT_ACCESS_TTL") as never
      }),
      refreshToken: rotated.token
    };
  }

  async logout(refreshToken: string | undefined, user?: RequestUser) {
    if (refreshToken) {
      await this.prisma.authToken.updateMany({
        where: { tokenHash: hashOpaqueToken(refreshToken), type: AuthTokenType.REFRESH, revokedAt: null },
        data: { revokedAt: new Date() }
      });
    }
    if (user) await this.audit(user.companyId, user.id, "LOGOUT", "User", user.id);
  }

  async requestPasswordReset(dto: RequestPasswordResetDto) {
    const email = dto.email.toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.status === UserStatus.DISABLED) {
      await this.audit(null, null, "PASSWORD_RESET_REQUESTED", "User", undefined, { email, deliverable: false });
      return { ok: true };
    }
    await this.prisma.authToken.updateMany({
      where: { userId: user.id, type: AuthTokenType.PASSWORD_RESET, consumedAt: null, revokedAt: null },
      data: { revokedAt: new Date() }
    });
    const token = await this.createAuthToken(user.id, user.companyId, AuthTokenType.PASSWORD_RESET, minutesFromNow(60));
    const devLink = await this.delivery.deliverPasswordReset({ email: user.email, token: token.token, path: "/reset-password" });
    await this.audit(user.companyId, user.id, "PASSWORD_RESET_REQUESTED", "User", user.id, { deliverable: true });
    return { ok: true, devLink };
  }

  async completePasswordReset(dto: CompletePasswordResetDto) {
    const authToken = await this.consumeToken(dto.token, AuthTokenType.PASSWORD_RESET);
    const passwordHash = await hash(dto.password, 12);
    await this.prisma.user.update({
      where: { id: authToken.userId },
      data: { passwordHash, status: UserStatus.ACTIVE }
    });
    await this.audit(authToken.companyId, authToken.userId, "PASSWORD_RESET_COMPLETED", "User", authToken.userId);
    return { ok: true };
  }

  async createInvite(actor: RequestUser, dto: CreateInviteDto) {
    if (actor.role === UserRole.PLATFORM_ADMIN && dto.role !== UserRole.PLATFORM_ADMIN) {
      throw new ForbiddenException("Platform admins can only invite platform admins in this flow.");
    }
    if (actor.role !== UserRole.PLATFORM_ADMIN && dto.role === UserRole.PLATFORM_ADMIN) {
      throw new ForbiddenException("Company users cannot invite platform admins.");
    }
    if (actor.role === UserRole.HR_ADMIN && dto.role === UserRole.OWNER) {
      throw new ForbiddenException("HR admins cannot invite owners.");
    }

    const companyId = dto.role === UserRole.PLATFORM_ADMIN ? null : actor.companyId;
    const email = dto.email.toLowerCase();
    const user = await this.prisma.user.upsert({
      where: { email },
      update: {
        name: dto.name,
        role: dto.role,
        companyId,
        employeeId: dto.employeeId ?? null,
        status: UserStatus.INVITED
      },
      create: {
        email,
        name: dto.name,
        role: dto.role,
        companyId,
        employeeId: dto.employeeId,
        passwordHash: await hash(createOpaqueToken(), 12),
        status: UserStatus.INVITED
      }
    });

    await this.prisma.authToken.updateMany({
      where: { userId: user.id, type: AuthTokenType.INVITE, consumedAt: null, revokedAt: null },
      data: { revokedAt: new Date() }
    });
    const token = await this.createAuthToken(user.id, companyId, AuthTokenType.INVITE, daysFromNow(7), actor.id);
    const devLink = await this.delivery.deliverInvite({ email, token: token.token, path: "/accept-invite" });
    await this.audit(companyId, actor.id, "INVITE_CREATED", "User", user.id, { invitedRole: dto.role });
    return { invitedUserId: user.id, devLink };
  }

  async acceptInvite(dto: AcceptInviteDto) {
    const authToken = await this.consumeToken(dto.token, AuthTokenType.INVITE);
    const passwordHash = await hash(dto.password, 12);
    const user = await this.prisma.user.update({
      where: { id: authToken.userId },
      data: { passwordHash, status: UserStatus.ACTIVE }
    });
    await this.audit(user.companyId, user.id, "INVITE_ACCEPTED", "User", user.id);
    return { ok: true };
  }

  private async createAuthToken(userId: string, companyId: string | null, type: AuthTokenType, expiresAt: Date, createdById?: string) {
    const token = createOpaqueToken();
    const record = await this.prisma.authToken.create({
      data: {
        userId,
        companyId,
        type,
        tokenHash: hashOpaqueToken(token),
        expiresAt,
        createdById
      }
    });
    return { token, record };
  }

  private async consumeToken(token: string, type: AuthTokenType) {
    const authToken = await this.prisma.authToken.findUnique({
      where: { tokenHash: hashOpaqueToken(token) }
    });
    if (!authToken || authToken.type !== type || authToken.consumedAt || authToken.revokedAt || authToken.expiresAt <= new Date()) {
      throw new BadRequestException("Invalid or expired token.");
    }
    return this.prisma.authToken.update({
      where: { id: authToken.id },
      data: { consumedAt: new Date() }
    });
  }

  private toCurrentUser(user: { id: string; companyId: string | null; employeeId: string | null; name: string; email: string; role: UserRole }) {
    return {
      id: user.id,
      companyId: user.companyId,
      employeeId: user.employeeId,
      name: user.name,
      email: user.email,
      role: user.role
    };
  }

  private async audit(companyId: string | null, actorUserId: string | null, action: string, entityType: string, entityId?: string, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({
      data: { companyId, actorUserId, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined }
    });
  }
}
