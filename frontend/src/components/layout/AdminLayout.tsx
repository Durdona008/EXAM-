import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Coffee,
  Package,
  ShoppingCart,
  Users,
  CalendarCheck,
  LogOut,
  Menu,
  X,
  Tag,
} from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { authApi } from '../../api/auth.api';
import toast from 'react-hot-toast';

const NAV_ITEMS = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: "Ko'rsatkichlar" },
  { to: '/admin/products', icon: Package, label: 'Mahsulotlar' },
  { to: '/admin/categories', icon: Tag, label: 'Kategoriyalar' },
  { to: '/admin/orders', icon: ShoppingCart, label: 'Buyurtmalar' },
  { to: '/admin/reservations', icon: CalendarCheck, label: 'Bronlar' },
  { to: '/admin/users', icon: Users, label: 'Foydalanuvchilar' },
];

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    try { await authApi.logout(); } catch {}
    logout();
    toast.success("Tizimdan chiqildi");
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-stone-950 flex">
      {/* Sidebar overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-stone-900 border-r border-stone-800 z-30 flex flex-col transition-transform duration-300
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 px-6 py-5 border-b border-stone-800">
          <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center">
            <Coffee size={16} className="text-stone-950" />
          </div>
          <span className="font-display font-bold text-stone-100">Admin Panel</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                    : 'text-stone-400 hover:text-stone-100 hover:bg-stone-800'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User + logout */}
        <div className="px-3 py-4 border-t border-stone-800">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center text-xs font-bold text-stone-950">
              {(user?.firstName?.[0] || user?.username?.[0] || 'A').toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-stone-200 truncate">
                {user?.firstName || user?.username}
              </p>
              <p className="text-xs text-stone-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-stone-400 hover:text-red-400 hover:bg-red-900/20 transition-all"
          >
            <LogOut size={16} />
            Chiqish
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-10 h-14 bg-stone-950/80 backdrop-blur border-b border-stone-900 flex items-center px-4 gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 text-stone-400 hover:text-stone-100 hover:bg-stone-800 rounded-lg"
          >
            <Menu size={18} />
          </button>
          <div className="flex-1" />
          <NavLink
            to="/"
            className="text-xs text-stone-500 hover:text-amber-400 transition-colors"
          >
            ← Saytga qaytish
          </NavLink>
        </header>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
