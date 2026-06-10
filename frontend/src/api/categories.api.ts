import { api } from './axios';
import { ApiResponse, Category, PaginatedResponse } from '../types';

export const categoriesApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<ApiResponse<PaginatedResponse<Category>>>('/categories', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<Category>>(`/categories/${id}`),

  create: (data: { name: string; image?: string }) =>
    api.post<ApiResponse<Category>>('/categories', data),

  update: (id: string, data: Partial<Category>) =>
    api.patch<ApiResponse<Category>>(`/categories/${id}`, data),

  delete: (id: string) => api.delete(`/categories/${id}`),

  uploadImage: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return api.post<ApiResponse<{ imageUrl: string }>>('/upload/category-image', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
