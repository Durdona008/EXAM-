import clsx from 'clsx';
import { OrderStatus, ReservationStatus } from '../../types';

interface BadgeProps {
  status: OrderStatus | ReservationStatus | string;
  className?: string;
}

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-yellow-900/50 text-yellow-400 border-yellow-800',
  ACCEPTED: 'bg-blue-900/50 text-blue-400 border-blue-800',
  PREPARING: 'bg-orange-900/50 text-orange-400 border-orange-800',
  READY: 'bg-purple-900/50 text-purple-400 border-purple-800',
  DELIVERED: 'bg-green-900/50 text-green-400 border-green-800',
  CONFIRMED: 'bg-blue-900/50 text-blue-400 border-blue-800',
  COMPLETED: 'bg-green-900/50 text-green-400 border-green-800',
  CANCELLED: 'bg-red-900/50 text-red-400 border-red-800',
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Kutilmoqda',
  ACCEPTED: 'Qabul qilindi',
  PREPARING: 'Tayyorlanmoqda',
  READY: 'Tayyor',
  DELIVERED: 'Yetkazildi',
  CONFIRMED: 'Tasdiqlandi',
  COMPLETED: 'Yakunlandi',
  CANCELLED: 'Bekor qilindi',
};

export default function Badge({ status, className }: BadgeProps) {
  const style = STATUS_STYLES[status] || 'bg-stone-800 text-stone-400 border-stone-700';
  const label = STATUS_LABELS[status] || status;
  return (
    <span
      className={clsx(
        'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border',
        style,
        className
      )}
    >
      {label}
    </span>
  );
}
