import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../../api/orders.api';
import { OrderStatus } from '../../types';
import Badge from '../../components/ui/Badge';
import Pagination from '../../components/ui/Pagination';
import Spinner from '../../components/ui/Spinner';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { ChevronDown, ChevronUp } from 'lucide-react';

const NEXT_STATUSES: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PENDING: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['DELIVERED'],
};

export default function AdminOrders() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', page, statusFilter],
    queryFn: () =>
      ordersApi.getAll({ page, limit: 15, status: statusFilter || undefined }).then((r) => r.data.data),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      ordersApi.updateStatus(id, status),
    onSuccess: () => { toast.success('Holat yangilandi'); qc.invalidateQueries({ queryKey: ['admin-orders'] }); },
    onError: () => toast.error('Xatolik'),
  });

  const orders = data?.data || [];

  const STATUS_OPTIONS: { value: OrderStatus | ''; label: string }[] = [
    { value: '', label: 'Barchasi' },
    { value: 'PENDING', label: 'Kutilmoqda' },
    { value: 'ACCEPTED', label: 'Qabul' },
    { value: 'PREPARING', label: 'Tayyorlanmoqda' },
    { value: 'READY', label: 'Tayyor' },
    { value: 'DELIVERED', label: 'Yetkazildi' },
    { value: 'CANCELLED', label: 'Bekor' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-100">Buyurtmalar</h1>
        <p className="text-stone-500 text-sm">{data?.meta?.total ?? 0} ta buyurtma</p>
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
        <div className="space-y-3">
          {orders.map((order) => {
            const nextStatuses = NEXT_STATUSES[order.status] || [];
            return (
              <div key={order.id} className="bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden">
                <button
                  onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}
                  className="w-full flex items-center gap-4 p-4 hover:bg-stone-800/30 transition-colors text-left"
                >
                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <p className="text-xs text-stone-500">ID</p>
                      <p className="text-sm font-mono text-stone-300">{order.id.slice(0, 8)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500">Foydalanuvchi</p>
                      <p className="text-sm text-stone-300 truncate">{order.user?.username || order.user?.email || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500">Jami</p>
                      <p className="text-sm font-semibold text-amber-400">{Number(order.totalPrice).toLocaleString()} so'm</p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500">Sana</p>
                      <p className="text-sm text-stone-400">{format(new Date(order.createdAt), 'dd.MM HH:mm')}</p>
                    </div>
                  </div>
                  <Badge status={order.status} />
                  {expandedId === order.id ? <ChevronUp size={16} className="text-stone-500" /> : <ChevronDown size={16} className="text-stone-500" />}
                </button>

                {expandedId === order.id && (
                  <div className="border-t border-stone-800 p-4">
                    {/* Items */}
                    <div className="space-y-2 mb-4">
                      {order.items?.map((item) => (
                        <div key={item.id} className="flex items-center justify-between text-sm">
                          <span className="text-stone-400">{item.product?.name || 'Mahsulot'} x{item.quantity}</span>
                          <span className="text-stone-300">{(Number(item.price) * item.quantity).toLocaleString()} so'm</span>
                        </div>
                      ))}
                    </div>

                    {/* Status actions */}
                    {nextStatuses.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        <span className="text-xs text-stone-500 self-center">Holat:</span>
                        {nextStatuses.map((s) => (
                          <button
                            key={s}
                            onClick={() => updateStatus.mutate({ id: order.id, status: s })}
                            disabled={updateStatus.isPending}
                            className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs rounded-lg border border-stone-700 transition-colors disabled:opacity-50"
                          >
                            → <Badge status={s} className="inline-flex ml-1" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {orders.length === 0 && <p className="text-center text-stone-500 py-20">Buyurtmalar yo'q</p>}
        </div>
      )}
      {data?.meta && <Pagination meta={data.meta} onPageChange={setPage} />}
    </div>
  );
}
