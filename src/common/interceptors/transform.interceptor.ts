import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  HttpStatus,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { Response } from 'express';
import {
  ApiResponse,
  STATUS_CODE_HEADER,
} from '../interfaces/api-response.interface';

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const response = context.switchToHttp().getResponse<Response>();
    const statusCode = response.statusCode || HttpStatus.OK;

    return next.handle().pipe(
      map((payload) => {
        response.setHeader(STATUS_CODE_HEADER, statusCode);

        // Already shaped as ApiResponse — pass through
        if (
          payload &&
          typeof payload === 'object' &&
          'statusCode' in payload &&
          'message' in payload &&
          'data' in payload
        ) {
          const shaped = payload as ApiResponse<T>;
          response.setHeader(STATUS_CODE_HEADER, shaped.statusCode);
          return shaped;
        }

        // Allow controllers to return { message, data }
        if (
          payload &&
          typeof payload === 'object' &&
          'message' in payload &&
          'data' in payload &&
          !('statusCode' in payload)
        ) {
          const { message, data } = payload as {
            message: string;
            data: T;
          };
          return {
            statusCode,
            message,
            data: data ?? null,
          };
        }

        return {
          statusCode,
          message: 'Success',
          data: (payload ?? null) as T | null,
        };
      }),
    );
  }
}
