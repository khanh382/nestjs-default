import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';
import { STATUS_CODE_HEADER } from '../common/interfaces/api-response.interface';

@Catch(QueryFailedError)
export class DatabaseExceptionFilter implements ExceptionFilter {
  catch(exception: QueryFailedError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    // Duplicate key
    if (exception.message.includes('duplicate key')) {
      const field = exception.message.match(/Key \((.*?)\)=/)?.[1];
      const value = exception.message.match(/=\((.*?)\)/)?.[1];
      const statusCode = HttpStatus.CONFLICT;

      response.setHeader(STATUS_CODE_HEADER, statusCode);
      return response.status(statusCode).json({
        statusCode,
        message: 'Resource already exists',
        data: { field, value },
      });
    }

    // Not-null constraint
    if (exception.message.includes('violates not-null constraint')) {
      const field = exception.message.match(/column "(.*?)"/)?.[1];
      const statusCode = HttpStatus.BAD_REQUEST;

      response.setHeader(STATUS_CODE_HEADER, statusCode);
      return response.status(statusCode).json({
        statusCode,
        message: 'Validation failed',
        data: {
          errors: [{ field, message: 'Field is required' }],
        },
      });
    }

    const statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    response.setHeader(STATUS_CODE_HEADER, statusCode);
    return response.status(statusCode).json({
      statusCode,
      message: 'Internal server error',
      data: null,
    });
  }
}
