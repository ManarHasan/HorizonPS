import { Global, Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ConfigService } from "@nestjs/config";
import { AiController } from "./ai.controller";
import { AiProcessor } from "./ai.processor";
import { AiService } from "./ai.service";

// Global so the candidates module can queue reviews without importing this optional module.
@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: { url: config.getOrThrow<string>("REDIS_URL") }
      })
    }),
    BullModule.registerQueue({ name: "ai-candidate-review" })
  ],
  controllers: [AiController],
  providers: [AiProcessor, AiService],
  exports: [BullModule]
})
export class AiModule {}
