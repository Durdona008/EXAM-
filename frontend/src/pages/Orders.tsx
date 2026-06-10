import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ordersApi } from '../api/orders.api';
import { OrderStatus } from '../types';
import Badge from '../components/ui/Badge';
import Pagination from '../components/ui/Pagination';
import Spinner from '../components/ui/Spinner';
import { format } from 'date-fns';
import { ShoppingBag, ChevronDown, ChevronUp } from 'lucide-react';

const STATUS_FILTERS: { value: OrderStatus | ''; label: string }[] = [
  { value: '', label: 'Barchasi' },
  { value: 'PENDING', label: 'Kutilmoqda' },
  { value: 'ACCEPTED', label: 'Qabul qilindi' },
  { value: 'PREPARING', label: 'Tayyorlanmoqda' },
  { value: 'READY', label: 'Tayyor' },
  { value: 'DELIVERED', label: 'Yetkazildi' },
  { value: 'CANCELLED', label: 'Bekor qilindi' },
];

export default function Orders() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['my-orders', page, status],
    queryFn: () =>
      ordersApi
        .getMyOrders({ page, limit: 10, status: status || undefined })
        .then((r) => r.data.data),
  });

  const orders = data?.data || [];
  const meta = data?.meta;

  return (
    <div className="min-h-screen pt-20">
      <div className="section-container py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <ShoppingBag size={28} className="text-amber-400" />
          <div>
            <h1 className="section-title">Buyurtmalarim</h1>
            <p className="text-stone-400 text-sm">Barcha buyurtmalaringiz tarixi</p>
          </div>
        </div>

        {/* Status filter */}
        <div className="flex flex-wrap gap-2 mb-6">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => { setStatus(f.value as OrderStatus | ''); setPage(1); }}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                status === f.value
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-800 text-stone-400 hover:text-stone-100 border border-stone-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20"><Spinner size="lg" /></div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20">
            <span className="text-5xl">📦</span>
            <p className="text-stone-400 mt-4 font-medium">Buyurtmalar topilmadi</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden">
                {/* Header row */}
                <button
                  onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}
                  className="w-full flex items-center justify-between p-5 hover:bg-stone-800/50 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 text-left">
                    <div>
                      <p className="text-xs text-stone-500 mb-0.5">Buyurtma #</p>
                      <p className="text-sm font-mono text-stone-300">{order.id.slice(0, 8)}...</p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500 mb-0.5">Sana</p>
                      <p className="text-sm text-stone-300">{format(new Date(order.createdAt), 'dd.MM.yyyy HH:mm')}</p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500 mb-0.5">Jami</p>
                      <p className="text-sm font-semibold text-amber-400">
                        {Number(order.totalPrice).toLocaleString()} so'm
                      </p>
                    </div>
                    <Badge status={order.status} />
                  </div>
                  {expandedId === order.id ? (
                    <ChevronUp size={18} className="text-stone-500 shrink-0" />
                  ) : (
                    <ChevronDown size={18} className="text-stone-500 shrink-0" />
                  )}
                </button>

                {/* Items */}
                {expandedId === order.id && order.items && (
                  <div className="border-t border-stone-800 px-5 pb-5">
                    <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mt-4 mb-3">
                      Mahsulotlar
                    </p>
                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between py-2 border-b border-stone-800 last:border-0">
                          <div className="flex items-center gap-3">
                            {item.product?.image ? (
                              <img src={item.product.image} alt="" className="w-10 h-10 rounded-lg object-cover bg-stone-700" />
                            ) : (
                              <div className="w-10 h-10 bg-stone-800 rounded-lg flex items-center justify-center text-lg">☕</div>
                            )}
                            <span className="text-sm text-stone-200">{item.product?.name || 'Mahsulot'}</span>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-stone-400">{item.quantity} x {Number(item.price).toLocaleString()}</p>
                            <p className="text-sm font-medium text-stone-200">
                              {(Number(item.price) * item.quantity).toLocaleString()} so'm
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end mt-3">
                      <p className="text-base font-bold text-amber-400">
                        Jami: {Number(order.totalPrice).toLocaleString()} so'm
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {meta && <Pagination meta={meta} onPageChange={setPage} />}
          </div>
        )}
      </div>
    </div>
  );
}
