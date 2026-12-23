import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserRole } from "@prisma/client";
import { PrismaService } from "../modules/prisma/prisma.service";
import { ROLES_KEY } from "./roles.decorator";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (!required?.length) return true;

    const user = context.switchToHttp().getRequest().user;
    if (!user || !required.includes(user.role)) {
      void this.prisma.auditLog.create({
        data: {
          companyId: user?.companyId ?? null,
          actorUserId: user?.id ?? null,
          action: "ACCESS_FORBIDDEN",
          entityType: "Route",
          metadata: {
            path: context.switchToHttp().getRequest().url,
            requiredRoles: required,
            actualRole: user?.role
          }
        }
      }).catch(() => undefined);
      throw new ForbiddenException("You do not have permission to perform this action.");
    }
    return true;
  }
}
