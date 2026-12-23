import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { Observable } from "rxjs";

@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    request.requestId = request.headers["x-request-id"] ?? randomUUID();
    context.switchToHttp().getResponse().setHeader("x-request-id", request.requestId);
    return next.handle();
  }
}
