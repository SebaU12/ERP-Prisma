export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: any;
  timestamp?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error?: any;
  timestamp?: string;
}

export interface HealthCheckData {
  timestamp: string;
  uptime: string;
  memory: {
    rss: string;
    heapTotal: string;
    heapUsed: string;
  };
  nodeVersion: string;
  platform: string;
}

export interface DatabaseCheckData {
  connected: boolean;
  responseTime: number;
  error: string | null;
  tablesCount: number;
  timestamp: string;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: PaginationMeta;
}