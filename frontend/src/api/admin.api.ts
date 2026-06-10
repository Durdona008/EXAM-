import { api } from './axios';
import { ApiResponse, DashboardStats, PaginatedResponse, User, UserRole } from '../types';

export const adminApi = {
  getDashboard: () =>
    api.get<ApiResponse<DashboardStats>>('/dashboard/statistics'),

  getUsers: (params?: { page?: number; limit?: number }) =>
    api.get<ApiResponse<PaginatedResponse<User>>>('/users', { params }),

  getUserById: (id: string) =>
    api.get<ApiResponse<User>>(`/users/${id}`),

  updateUserRole: (id: string, role: UserRole) =>
    api.patch<ApiResponse<User>>(`/users/${id}/role`, { role }),

  toggleUserActive: (id: string) =>
    api.patch<ApiResponse<User>>(`/users/${id}/toggle-active`),

  deleteUser: (id: string) => api.delete(`/users/${id}`),

  uploadProductImage: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return api.post<ApiResponse<{ imageUrl: string }>>('/upload/product-image', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
