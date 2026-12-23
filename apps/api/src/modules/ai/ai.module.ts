import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { AiController } from "./ai.controller";
import { AiProcessor } from "./ai.processor";
import { AiService } from "./ai.service";

@Module({
  imports: [BullModule.registerQueue({ name: "ai-candidate-review" })],
  controllers: [AiController],
  providers: [AiProcessor, AiService]
})
export class AiModule {}
