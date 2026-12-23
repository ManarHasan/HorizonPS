import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

interface DeliveryInput {
  email: string;
  token: string;
  path: string;
}

@Injectable()
export class AuthDeliveryService {
  private readonly logger = new Logger(AuthDeliveryService.name);

  constructor(private readonly config: ConfigService) {}

  async deliverInvite(input: DeliveryInput) {
    return this.deliver("invite", input);
  }

  async deliverPasswordReset(input: DeliveryInput) {
    return this.deliver("password reset", input);
  }

  private async deliver(kind: string, input: DeliveryInput) {
    const origin = this.config.getOrThrow<string>("WEB_ORIGIN");
    const devLink = `${origin}${input.path}/${input.token}`;
    this.logger.log(`Development ${kind} link for ${input.email}: ${devLink}`);
    return this.config.get("NODE_ENV") === "development" ? devLink : undefined;
  }
}
