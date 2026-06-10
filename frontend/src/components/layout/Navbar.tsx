import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, LogOut, Menu, X, Coffee, LayoutDashboard } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { authApi } from '../../api/auth.api';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const { totalItems, toggleCart } = useCartStore();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {}
    logout();
    toast.success('Tizimdan chiqildi');
    navigate('/');
  };

  const navLinks = [
    { to: '/', label: 'Bosh sahifa' },
    { to: '/menu', label: 'Menyu' },
    { to: '/reservation', label: 'Bron qilish' },
  ];

  const itemCount = totalItems();

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        scrolled ? 'glass shadow-2xl shadow-black/50' : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 bg-amber-500 rounded-xl flex items-center justify-center group-hover:bg-amber-400 transition-colors">
              <Coffee size={20} className="text-stone-950" />
            </div>
            <span className="font-display font-bold text-xl text-stone-100">
              Luna <span className="text-gradient">Brew</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'text-amber-400 bg-amber-500/10'
                      : 'text-stone-300 hover:text-amber-400 hover:bg-stone-800'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            {isAuthenticated && (
              <NavLink
                to="/orders"
                className={({ isActive }) =>
                  `px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'text-amber-400 bg-amber-500/10'
                      : 'text-stone-300 hover:text-amber-400 hover:bg-stone-800'
                  }`
                }
              >
                Buyurtmalar
              </NavLink>
            )}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {/* Cart */}
            <button
              onClick={toggleCart}
              className="relative p-2.5 text-stone-300 hover:text-amber-400 hover:bg-stone-800 rounded-xl transition-all"
            >
              <ShoppingCart size={20} />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-amber-500 text-stone-950 text-xs font-bold rounded-full flex items-center justify-center">
                  {itemCount > 9 ? '9+' : itemCount}
                </span>
              )}
            </button>

            {isAuthenticated ? (
              <div className="hidden md:flex items-center gap-2">
                {user?.role === 'ADMIN' && (
                  <Link
                    to="/admin/dashboard"
                    className="p-2.5 text-stone-300 hover:text-amber-400 hover:bg-stone-800 rounded-xl transition-all"
                    title="Admin panel"
                  >
                    <LayoutDashboard size={20} />
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="flex items-center gap-2 px-3 py-2 bg-stone-800 hover:bg-stone-700 rounded-xl transition-all"
                >
                  <div className="w-7 h-7 bg-amber-500 rounded-lg flex items-center justify-center">
                    <span className="text-xs font-bold text-stone-950">
                      {(user?.firstName?.[0] || user?.username?.[0] || 'U').toUpperCase()}
                    </span>
                  </div>
                  <span className="text-sm text-stone-300 max-w-[100px] truncate">
                    {user?.firstName || user?.username}
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="p-2.5 text-stone-400 hover:text-red-400 hover:bg-stone-800 rounded-xl transition-all"
                  title="Chiqish"
                >
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-stone-300 hover:text-amber-400 transition-colors"
                >
                  Kirish
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold rounded-xl transition-all active:scale-95"
                >
                  Ro'yxatdan o'tish
                </Link>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2.5 text-stone-300 hover:text-amber-400 hover:bg-stone-800 rounded-xl transition-all"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden glass border-t border-stone-800 px-4 py-4 space-y-1 animate-fade-in">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive ? 'text-amber-400 bg-amber-500/10' : 'text-stone-300 hover:text-amber-400'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          {isAuthenticated ? (
            <>
              <NavLink
                to="/orders"
                onClick={() => setMobileOpen(false)}
                className="block px-4 py-3 rounded-xl text-sm font-medium text-stone-300 hover:text-amber-400"
              >
                Buyurtmalar
              </NavLink>
              <NavLink
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="block px-4 py-3 rounded-xl text-sm font-medium text-stone-300 hover:text-amber-400"
              >
                Profil
              </NavLink>
              {user?.role === 'ADMIN' && (
                <NavLink
                  to="/admin/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="block px-4 py-3 rounded-xl text-sm font-medium text-stone-300 hover:text-amber-400"
                >
                  Admin panel
                </NavLink>
              )}
              <button
                onClick={() => { handleLogout(); setMobileOpen(false); }}
                className="w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:bg-red-900/20"
              >
                Chiqish
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-2 pt-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-3 text-center border border-stone-700 text-stone-300 rounded-xl"
              >
                Kirish
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-3 text-center bg-amber-500 text-stone-950 font-semibold rounded-xl"
              >
                Ro'yxatdan o'tish
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
