export type UserRole = 'USER' | 'ADMIN' | 'MODERATOR';

export interface User {
  id: string;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  role: UserRole;
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface Category {
  id: string;
  name: string;
  image?: string;
  _count?: { products: number };
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  isAvailable: boolean;
  categoryId: string;
  category?: Category;
  _count?: { reviews: number; orderItems: number };
  averageRating?: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  product?: Product;
}

export type OrderStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'READY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface Order {
  id: string;
  userId: string;
  totalPrice: number;
  status: OrderStatus;
  items: OrderItem[];
  user?: Pick<User, 'id' | 'username' | 'email'>;
  createdAt: string;
  updatedAt: string;
}

export type ReservationStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'COMPLETED';

export interface Reservation {
  id: string;
  fullName: string;
  phone: string;
  guestsCount: number;
  reservationDate: string;
  reservationTime: string;
  specialRequest?: string;
  status: ReservationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  userId: string;
  productId: string;
  rating: number;
  comment?: string;
  user?: Pick<User, 'id' | 'username' | 'firstName' | 'lastName'>;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewsWithStats {
  averageRating: number;
  ratingDistribution: Record<string, number>;
  data: Review[];
  meta: PaginationMeta;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface DashboardStats {
  totals: {
    users: number;
    products: number;
    categories: number;
    orders: number;
    reservations: number;
    reviews: number;
  };
  revenue: number;
  orders: Record<OrderStatus, number>;
  reservations: Record<ReservationStatus, number>;
  recentOrders: Order[];
  topReviewedProducts: Product[];
}

export interface ProductQuery {
  search?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  isAvailable?: boolean;
  sort?: 'newest' | 'oldest' | 'price_asc' | 'price_desc';
  page?: number;
  limit?: number;
}
