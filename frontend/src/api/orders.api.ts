import { api } from './axios';
import { ApiResponse, Order, OrderStatus, PaginatedResponse } from '../types';

interface CreateOrderDto {
  items: { productId: string; quantity: number }[];
}

export const ordersApi = {
  create: (data: CreateOrderDto) =>
    api.post<ApiResponse<Order>>('/orders', data),

  getMyOrders: (params?: { page?: number; limit?: number; status?: OrderStatus }) =>
    api.get<ApiResponse<PaginatedResponse<Order>>>('/orders/my-orders', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<Order>>(`/orders/${id}`),

  updateStatus: (id: string, status: OrderStatus) =>
    api.patch<ApiResponse<Order>>(`/orders/${id}/status`, { status }),

  getAll: (params?: { page?: number; limit?: number; status?: OrderStatus }) =>
    api.get<ApiResponse<PaginatedResponse<Order>>>('/orders', { params }),

  delete: (id: string) => api.delete(`/orders/${id}`),
};
