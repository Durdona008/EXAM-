import { api } from './axios';
import { ApiResponse, PaginatedResponse, Product, ProductQuery } from '../types';

export const productsApi = {
  getAll: (params?: ProductQuery) =>
    api.get<ApiResponse<PaginatedResponse<Product>>>('/products', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<Product>>(`/products/${id}`),

  getByCategory: (categoryId: string, params?: { page?: number; limit?: number }) =>
    api.get<ApiResponse<PaginatedResponse<Product>>>(`/products/category/${categoryId}`, { params }),

  create: (data: {
    name: string;
    description?: string;
    price: number;
    categoryId: string;
    isAvailable?: boolean;
    image?: string;
  }) => api.post<ApiResponse<Product>>('/products', data),

  update: (id: string, data: Partial<Product>) =>
    api.patch<ApiResponse<Product>>(`/products/${id}`, data),

  delete: (id: string) => api.delete(`/products/${id}`),
};
