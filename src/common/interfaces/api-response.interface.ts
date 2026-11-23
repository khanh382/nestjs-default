export const STATUS_CODE_HEADER = 'X-Status-Code';

export interface ApiResponse<T = unknown> {
  statusCode: number;
  message: string;
  data: T | null;
}
