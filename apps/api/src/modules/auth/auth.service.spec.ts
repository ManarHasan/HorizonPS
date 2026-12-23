import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { AuthTokenType, UserRole, UserStatus } from "@prisma/client";
import { hash } from "bcryptjs";
import { AuthDeliveryService } from "./auth-delivery.service";
import { AuthService } from "./auth.service";
import { hashOpaqueToken } from "./token-utils";

function createService(prisma: any) {
  const jwt = { signAsync: jest.fn(async () => "signed-access-token") } as unknown as JwtService;
  const config = {
    get: jest.fn((key: string) => key === "NODE_ENV" ? "development" : undefined),
    getOrThrow: jest.fn((key: string) => {
      const values: Record<string, string> = {
        JWT_ACCESS_SECRET: "access-secret-long-enough",
        JWT_ACCESS_TTL: "15m",
        JWT_REFRESH_SECRET: "refresh-secret-long-enough",
        JWT_REFRESH_TTL: "7d"
      };
      return values[key] ?? "value";
    })
  } as unknown as ConfigService;
  const delivery = {
    deliverInvite: jest.fn(async () => "http://localhost:5173/accept-invite/dev-token"),
    deliverPasswordReset: jest.fn(async () => "http://localhost:5173/reset-password/dev-token")
  } as unknown as AuthDeliveryService;
  return { service: new AuthService(prisma, jwt, config, delivery), jwt, delivery };
}

describe("AuthService", () => {
  it("logs in active users and creates a refresh token record", async () => {
    const passwordHash = await hash("Password123!", 12);
    const prisma = {
      user: {
        findUnique: jest.fn(async () => ({
          id: "user-1",
          companyId: "company-1",
          employeeId: "employee-1",
          name: "Owner",
          email: "owner@example.com",
          passwordHash,
          role: UserRole.OWNER,
          status: UserStatus.ACTIVE
        })),
        update: jest.fn(async () => undefined)
      },
      authToken: { create: jest.fn(async (args) => ({ id: "token-1", ...args.data })) },
      auditLog: { create: jest.fn(async () => undefined) }
    };
    const { service } = createService(prisma);

    const result = await service.login({ email: "OWNER@example.com", password: "Password123!" });

    expect(result.user.email).toBe("owner@example.com");
    expect(result.accessToken).toBe("signed-access-token");
    expect(result.refreshToken).toBeTruthy();
    expect(prisma.authToken.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ type: AuthTokenType.REFRESH, userId: "user-1" })
    }));
  });

  it("rotates refresh tokens and revokes the old token", async () => {
    const refreshToken = "refresh-token";
    const prisma = {
      authToken: {
        findUnique: jest.fn(async () => ({
          id: "old-token",
          userId: "user-1",
          companyId: "company-1",
          type: AuthTokenType.REFRESH,
          tokenHash: hashOpaqueToken(refreshToken),
          expiresAt: new Date(Date.now() + 60_000),
          consumedAt: null,
          revokedAt: null,
          user: {
            id: "user-1",
            companyId: "company-1",
            employeeId: "employee-1",
            name: "Owner",
            email: "owner@example.com",
            role: UserRole.OWNER,
            status: UserStatus.ACTIVE
          }
        })),
        update: jest.fn(async () => undefined),
        create: jest.fn(async (args) => ({ id: "new-token", ...args.data }))
      },
      auditLog: { create: jest.fn(async () => undefined) }
    };
    const { service } = createService(prisma);

    const result = await service.refresh(refreshToken);

    expect(result.user.id).toBe("user-1");
    expect(prisma.authToken.update).toHaveBeenCalledWith({
      where: { id: "old-token" },
      data: { consumedAt: expect.any(Date), revokedAt: expect.any(Date) }
    });
    expect(prisma.authToken.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ type: AuthTokenType.REFRESH, userId: "user-1" })
    }));
  });
});
