import { Body, Controller, Get, Post, Req, Res } from "@nestjs/common";
import { Request, Response } from "express";
import { UserRole } from "@prisma/client";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Public } from "../../shared/public.decorator";
import { Roles } from "../../shared/roles.decorator";
import { AuthService } from "./auth.service";
import { AcceptInviteDto, CompletePasswordResetDto, CreateInviteDto, LoginDto, RequestPasswordResetDto } from "./dto";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post("login")
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.login(dto);
    this.setAuthCookies(res, result.accessToken, result.refreshToken);
    return { data: { user: result.user } };
  }

  @Public()
  @Post("refresh")
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.refresh(req.cookies?.refreshToken);
    this.setAuthCookies(res, result.accessToken, result.refreshToken);
    return { data: { user: result.user } };
  }

  @Public()
  @Post("logout")
  async logout(@Req() req: Request, @CurrentUser() user: RequestUser | undefined, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.refreshToken, user);
    this.clearAuthCookies(res);
    return { data: { ok: true } };
  }

  @Get("me")
  me(@CurrentUser() user: RequestUser) {
    return { data: user };
  }

  @Public()
  @Post("password-reset/request")
  async requestPasswordReset(@Body() dto: RequestPasswordResetDto) {
    return { data: await this.auth.requestPasswordReset(dto) };
  }

  @Public()
  @Post("password-reset/complete")
  async completePasswordReset(@Body() dto: CompletePasswordResetDto) {
    return { data: await this.auth.completePasswordReset(dto) };
  }

  @Post("invites")
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.OWNER, UserRole.HR_ADMIN)
  async createInvite(@CurrentUser() user: RequestUser, @Body() dto: CreateInviteDto) {
    return { data: await this.auth.createInvite(user, dto) };
  }

  @Public()
  @Post("invites/accept")
  async acceptInvite(@Body() dto: AcceptInviteDto) {
    return { data: await this.auth.acceptInvite(dto) };
  }

  private setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
    const common = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/"
    };
    res.cookie("accessToken", accessToken, { ...common, maxAge: 15 * 60_000 });
    res.cookie("refreshToken", refreshToken, { ...common, maxAge: 7 * 86_400_000 });
  }

  private clearAuthCookies(res: Response) {
    res.clearCookie("accessToken", { path: "/" });
    res.clearCookie("refreshToken", { path: "/" });
  }
}
