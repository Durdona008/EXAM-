import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api/admin.api';
import { Users, Package, ShoppingCart, CalendarCheck, Star, TrendingUp, DollarSign } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import Badge from '../../components/ui/Badge';
import { format } from 'date-fns';
import { Order } from '../../types';

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => adminApi.getDashboard().then((r) => r.data.data),
    refetchInterval: 30000,
  });

  if (isLoading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (!data) return null;

  const statCards = [
    { label: 'Jami foydalanuvchilar', value: data.totals.users, icon: <Users size={20} />, color: 'blue' },
    { label: 'Mahsulotlar', value: data.totals.products, icon: <Package size={20} />, color: 'purple' },
    { label: 'Buyurtmalar', value: data.totals.orders, icon: <ShoppingCart size={20} />, color: 'amber' },
    { label: 'Bronlar', value: data.totals.reservations, icon: <CalendarCheck size={20} />, color: 'green' },
    { label: 'Sharhlar', value: data.totals.reviews, icon: <Star size={20} />, color: 'orange' },
    {
      label: "Tushum (yetkazilgan)",
      value: `${Number(data.revenue).toLocaleString()} so'm`,
      icon: <DollarSign size={20} />,
      color: 'emerald',
    },
  ];

  const colorMap: Record<string, string> = {
    blue: 'bg-blue-500/10 text-blue-400 border-blue-800/30',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-800/30',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-800/30',
    green: 'bg-green-500/10 text-green-400 border-green-800/30',
    orange: 'bg-orange-500/10 text-orange-400 border-orange-800/30',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-800/30',
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-stone-100">Ko'rsatkichlar</h1>
        <p className="text-stone-500 text-sm mt-1">Bugungi holat</p>
      </div>

      {/* Stat grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className={`bg-stone-900 border rounded-2xl p-5 flex items-start gap-4 ${colorMap[card.color]?.split(' ').slice(-1)[0] || 'border-stone-800'}`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${colorMap[card.color]?.split(' ').slice(0, 2).join(' ')}`}>
              {card.icon}
            </div>
            <div>
              <p className="text-xs text-stone-500 mb-1">{card.label}</p>
              <p className="text-xl font-bold text-stone-100">{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order status */}
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6">
          <h2 className="font-semibold text-stone-100 mb-5 flex items-center gap-2">
            <TrendingUp size={18} className="text-amber-400" />
            Buyurtma holatlari
          </h2>
          <div className="space-y-3">
            {Object.entries(data.orders).map(([status, count]) => {
              const total = Object.values(data.orders).reduce((a, b) => a + b, 0);
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={status} className="flex items-center gap-3">
                  <Badge status={status} className="w-32 justify-center shrink-0" />
                  <div className="flex-1 h-2 bg-stone-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-stone-300 w-8 text-right">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Reservation status */}
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6">
          <h2 className="font-semibold text-stone-100 mb-5 flex items-center gap-2">
            <CalendarCheck size={18} className="text-amber-400" />
            Bron holatlari
          </h2>
          <div className="space-y-3">
            {Object.entries(data.reservations).map(([status, count]) => {
              const total = Object.values(data.reservations).reduce((a, b) => a + b, 0);
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={status} className="flex items-center gap-3">
                  <Badge status={status} className="w-32 justify-center shrink-0" />
                  <div className="flex-1 h-2 bg-stone-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-sm font-medium text-stone-300 w-8 text-right">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent orders */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6">
        <h2 className="font-semibold text-stone-100 mb-5">So'nggi buyurtmalar</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b border-stone-800">
                {['ID', 'Foydalanuvchi', 'Jami', 'Holat', 'Sana'].map((h) => (
                  <th key={h} className="pb-3 text-xs font-semibold text-stone-500 uppercase tracking-wider pr-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800">
              {(data.recentOrders || []).map((order: Order) => (
                <tr key={order.id} className="hover:bg-stone-800/30 transition-colors">
                  <td className="py-3 pr-4 font-mono text-stone-400 text-xs">{order.id.slice(0, 8)}</td>
                  <td className="py-3 pr-4 text-stone-300">{order.user?.username || order.user?.email || '-'}</td>
                  <td className="py-3 pr-4 text-amber-400 font-medium">
                    {Number(order.totalPrice).toLocaleString()} so'm
                  </td>
                  <td className="py-3 pr-4"><Badge status={order.status} /></td>
                  <td className="py-3 text-stone-500">{format(new Date(order.createdAt), 'dd.MM.yyyy')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(!data.recentOrders || data.recentOrders.length === 0) && (
            <p className="text-stone-500 text-sm text-center py-8">Buyurtmalar yo'q</p>
          )}
        </div>
      </div>
    </div>
  );
}
