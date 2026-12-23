import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus
} from "@nestjs/common";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const payload = exception instanceof HttpException ? exception.getResponse() : {};
    const message =
      typeof payload === "object" && payload && "message" in payload
        ? (payload as { message: string | string[] }).message
        : "Unexpected server error";

    response.status(status).json({
      message: Array.isArray(message) ? message.join(", ") : message,
      code: status >= 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR",
      fieldErrors: {},
      requestId: request.requestId
    });
  }
}
