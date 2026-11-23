import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import {
  ApiResponse,
  STATUS_CODE_HEADER,
} from '../interfaces/api-response.interface';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let data: unknown = null;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const body = exceptionResponse as Record<string, unknown>;

        if (Array.isArray(body.message)) {
          message = body.message.join('; ');
          data = { errors: body.message };
        } else if (typeof body.message === 'string') {
          message = body.message;
        }

        if (body.data !== undefined) {
          data = body.data;
        }
      }
    } else if (exception instanceof Error) {
      message = exception.message || message;
    }

    // Ensure message is always a non-empty English string for clients
    if (!message || typeof message !== 'string') {
      message = 'An unexpected error occurred';
    }

    response.setHeader(STATUS_CODE_HEADER, statusCode);

    const body: ApiResponse = {
      statusCode,
      message,
      data,
    };

    response.status(statusCode).json(body);
  }
}
