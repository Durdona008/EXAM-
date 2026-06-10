import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reservationsApi } from '../../api/reservations.api';
import { ReservationStatus } from '../../types';
import Badge from '../../components/ui/Badge';
import Pagination from '../../components/ui/Pagination';
import Spinner from '../../components/ui/Spinner';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Calendar, Users, Phone, Clock, Trash2 } from 'lucide-react';

const NEXT_STATUSES: Partial<Record<ReservationStatus, ReservationStatus[]>> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['COMPLETED', 'CANCELLED'],
};

export default function AdminReservations() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | ''>('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reservations', page, statusFilter],
    queryFn: () =>
      reservationsApi.getAll({ page, limit: 12, status: statusFilter || undefined }).then((r) => r.data.data),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReservationStatus }) =>
      reservationsApi.updateStatus(id, status),
    onSuccess: () => { toast.success('Yangilandi'); qc.invalidateQueries({ queryKey: ['admin-reservations'] }); },
    onError: () => toast.error('Xatolik'),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => reservationsApi.delete(id),
    onSuccess: () => { toast.success("O'chirildi"); qc.invalidateQueries({ queryKey: ['admin-reservations'] }); },
    onError: () => toast.error('Xatolik'),
  });

  const reservations = data?.data || [];

  const STATUS_OPTIONS: { value: ReservationStatus | ''; label: string }[] = [
    { value: '', label: 'Barchasi' },
    { value: 'PENDING', label: 'Kutilmoqda' },
    { value: 'CONFIRMED', label: 'Tasdiqlandi' },
    { value: 'COMPLETED', label: 'Yakunlandi' },
    { value: 'CANCELLED', label: 'Bekor' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-100">Bronlar</h1>
        <p className="text-stone-500 text-sm">{data?.meta?.total ?? 0} ta bron</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((s) => (
          <button
            key={s.value}
            onClick={() => { setStatusFilter(s.value as any); setPage(1); }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              statusFilter === s.value ? 'bg-amber-500 text-stone-950' : 'bg-stone-800 text-stone-400 border border-stone-700 hover:text-stone-100'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {reservations.map((res) => {
            const nextStatuses = NEXT_STATUSES[res.status] || [];
            return (
              <div key={res.id} className="bg-stone-900 border border-stone-800 rounded-2xl p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-stone-100">{res.fullName}</p>
                    <div className="flex items-center gap-1.5 mt-1 text-stone-500 text-sm">
                      <Phone size={13} />
                      <span>{res.phone}</span>
                    </div>
                  </div>
                  <Badge status={res.status} />
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2 text-stone-400">
                    <Calendar size={14} className="text-amber-500" />
                    <span>{format(new Date(res.reservationDate), 'dd.MM.yyyy')}</span>
                  </div>
                  <div className="flex items-center gap-2 text-stone-400">
                    <Clock size={14} className="text-amber-500" />
                    <span>{res.reservationTime}</span>
                  </div>
                  <div className="flex items-center gap-2 text-stone-400">
                    <Users size={14} className="text-amber-500" />
                    <span>{res.guestsCount} ta mehmon</span>
                  </div>
                  <div className="text-stone-600 text-xs">
                    {format(new Date(res.createdAt), 'dd.MM HH:mm')}
                  </div>
                </div>

                {res.specialRequest && (
                  <p className="text-xs text-stone-500 bg-stone-800 rounded-lg p-2.5">
                    {res.specialRequest}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 mt-auto">
                  {nextStatuses.map((s) => (
                    <button
                      key={s}
                      onClick={() => updateStatus.mutate({ id: res.id, status: s })}
                      disabled={updateStatus.isPending}
                      className="flex-1 text-xs py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-lg border border-stone-700 transition-colors disabled:opacity-50"
                    >
                      {s === 'CONFIRMED' ? 'Tasdiqlash' : s === 'COMPLETED' ? 'Yakunlash' : 'Bekor qilish'}
                    </button>
                  ))}
                  <button
                    onClick={() => { if (confirm("O'chirish?")) deleteMut.mutate(res.id); }}
                    className="p-1.5 text-stone-500 hover:text-red-400 hover:bg-stone-800 rounded-lg transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
          {reservations.length === 0 && (
            <div className="col-span-full text-center py-20 text-stone-500">Bronlar yo'q</div>
          )}
        </div>
      )}
      {data?.meta && <Pagination meta={data.meta} onPageChange={setPage} />}
    </div>
  );
}
