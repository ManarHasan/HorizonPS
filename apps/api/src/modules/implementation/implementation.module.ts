import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { ImplementationController } from "./implementation.controller";
import { ImplementationService } from "./implementation.service";

@Module({
  imports: [PrismaModule],
  controllers: [ImplementationController],
  providers: [ImplementationService],
  exports: [ImplementationService]
})
export class ImplementationModule {}
