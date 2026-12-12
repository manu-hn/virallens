
/**
 * Standard API success response.
 */
export interface ApiSuccessResponse<T> {
    success: true;
    message?: string;
    data: T;
}

/**
 * API response containing only a success message.
 */
export interface ApiMessageResponse {
    success: true;
    message: string;
}

/**
 * Individual API validation or error detail.
 */
export interface ApiErrorDetail {
    field: string;
    message: string;
}

/**
 * Standard API error response.
 */
export interface ApiErrorResponse {
    success: false;
    error: {
        message: string;
        code?: string;
        details?: ApiErrorDetail[];
    };
}
