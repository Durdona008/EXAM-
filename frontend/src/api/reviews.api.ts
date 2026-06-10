import { api } from './axios';
import { ApiResponse, Review, ReviewsWithStats } from '../types';

export const reviewsApi = {
  create: (data: { productId: string; rating: number; comment?: string }) =>
    api.post<ApiResponse<Review>>('/reviews', data),

  getByProduct: (productId: string, params?: { page?: number; limit?: number }) =>
    api.get<ApiResponse<ReviewsWithStats>>(`/reviews/product/${productId}`, { params }),

  update: (id: string, data: { rating?: number; comment?: string }) =>
    api.patch<ApiResponse<Review>>(`/reviews/${id}`, data),

  delete: (id: string) => api.delete(`/reviews/${id}`),
};
