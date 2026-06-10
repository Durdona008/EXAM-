import { api } from './axios';
import { ApiResponse, AuthResponse, User } from '../types';

export const authApi = {
  register: (data: { email: string; username: string; password: string }) =>
    api.post<ApiResponse<AuthResponse>>('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post<ApiResponse<AuthResponse>>('/auth/login', data),

  logout: () => api.post('/auth/logout'),

  getProfile: () => api.get<ApiResponse<User>>('/auth/profile'),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.patch('/auth/change-password', data),

  refreshToken: (refreshToken: string) =>
    api.post<ApiResponse<{ accessToken: string }>>('/auth/refresh', { refreshToken }),
};
