import "reflect-metadata";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { ValidationPipe, VersioningType } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { NextFunction, Request, Response } from "express";
import { resolve } from "node:path";
import { AppModule } from "./app.module";
import { ApiExceptionFilter } from "./shared/api-exception.filter";
import { RequestIdInterceptor } from "./shared/request-id.interceptor";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const webOrigin = config.getOrThrow<string>("WEB_ORIGIN");

  app.setGlobalPrefix("api");
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: "1" });
  const webDistDir = config.get<string>("WEB_DIST_DIR");
  if (webDistDir) {
    // Single-container hosting. Comes before helmet, whose CSP would block the inline theme script.
    const root = resolve(webDistDir);
    app.useStaticAssets(root);
    app.use((request: Request, response: Response, next: NextFunction) => {
      if (request.method !== "GET" || request.path.startsWith("/api/")) return next();
      response.sendFile("index.html", { root });
    });
  }
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: webOrigin,
    credentials: true
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true
    })
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useGlobalInterceptors(new RequestIdInterceptor());

  await app.listen(config.get<number>("PORT", 3000));
}

void bootstrap();
