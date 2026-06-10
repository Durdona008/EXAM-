import { api } from './axios';
import { ApiResponse, PaginatedResponse, Reservation, ReservationStatus } from '../types';

interface CreateReservationDto {
  fullName: string;
  phone: string;
  email?: string;
  guestsCount: number;
  reservationDate: string;
  reservationTime: string;
  specialRequest?: string;
}

export const reservationsApi = {
  create: (data: CreateReservationDto) =>
    api.post<ApiResponse<Reservation>>('/reservations', data),

  getAll: (params?: { page?: number; limit?: number; status?: ReservationStatus }) =>
    api.get<ApiResponse<PaginatedResponse<Reservation>>>('/reservations', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<Reservation>>(`/reservations/${id}`),

  updateStatus: (id: string, status: ReservationStatus) =>
    api.patch<ApiResponse<Reservation>>(`/reservations/${id}/status`, { status }),

  delete: (id: string) => api.delete(`/reservations/${id}`),
};
