import { Controller, Get } from "@nestjs/common";
import { Public } from "../../shared/public.decorator";

@Controller("health")
export class HealthController {
  @Public()
  @Get()
  health() {
    return {
      data: {
        status: "ok",
        service: "hrms-lite-api",
        timestamp: new Date().toISOString()
      }
    };
  }
}
