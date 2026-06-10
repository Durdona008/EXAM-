import { useForm } from 'react-hook-form';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Coffee, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import { useState } from 'react';

interface LoginForm {
  email: string;
  password: string;
}

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuthStore();
  const [showPw, setShowPw] = useState(false);
  const from = (location.state as any)?.from?.pathname || '/';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    try {
      const res = await authApi.login(data);
      const { user, accessToken, refreshToken } = res.data.data;
      setAuth(user, accessToken, refreshToken);
      toast.success(`Xush kelibsiz, ${user.firstName || user.username}!`);
      navigate(from, { replace: true });
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : msg || 'Login xatosi');
    }
  };

  return (
    <div className="min-h-screen hero-bg flex">
      {/* Left panel - decoration */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-black/20 backdrop-blur-sm p-12 border-r border-white/10">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-9 h-9 bg-amber-500 rounded-xl flex items-center justify-center">
            <Coffee size={20} className="text-stone-950" />
          </div>
          <span className="font-display font-bold text-xl text-stone-100">
            Luna <span className="text-gradient">Brew</span>
          </span>
        </Link>

        <div>
          <blockquote className="font-display text-3xl italic text-stone-200 leading-relaxed mb-6">
            "Yaxshi qahva — yaxshi kun boshlanishidir."
          </blockquote>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500/20 rounded-full flex items-center justify-center">
              <span className="text-amber-400 font-bold">F</span>
            </div>
            <div>
              <p className="text-stone-300 font-medium text-sm">Luna Brew</p>
              <p className="text-stone-600 text-xs">Toshkent, O'zbekiston</p>
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          {['☕', '🫖', '🍰', '🧁'].map((e) => (
            <span key={e} className="text-3xl opacity-30">{e}</span>
          ))}
        </div>
      </div>

      {/* Right panel - form */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-black/10">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <Link to="/" className="flex items-center justify-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-amber-500 rounded-xl flex items-center justify-center">
              <Coffee size={18} className="text-stone-950" />
            </div>
            <span className="font-display font-bold text-xl">Luna Brew</span>
          </Link>

          <h1 className="font-display text-2xl font-bold text-white mb-1">Xush kelibsiz!</h1>
          <p className="text-white/70 text-sm mb-8">Hisobingizga kiring</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-white/85 mb-1.5">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="email"
                  {...register('email', { required: 'Email majburiy' })}
                  placeholder="sizning@email.uz"
                  className={`input-field pl-9 ${errors.email ? 'border-red-500' : ''}`}
                />
              </div>
              {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-white/85 mb-1.5">Parol</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type={showPw ? 'text' : 'password'}
                  {...register('password', { required: 'Parol majburiy' })}
                  placeholder="••••••••"
                  className={`input-field pl-9 pr-10 ${errors.password ? 'border-red-500' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-white hover:bg-stone-100 disabled:bg-white/30 text-stone-950 font-semibold py-3 rounded-xl transition-all active:scale-[0.98] mt-2 flex items-center justify-center gap-2 shadow-lg shadow-black/20"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-stone-800/30 border-t-stone-800 rounded-full animate-spin" />
              ) : (
                'Kirish'
              )}
            </button>
          </form>

          <p className="text-center text-white/60 text-sm mt-6">
            Hisobingiz yo'qmi?{' '}
            <Link to="/register" className="text-white font-semibold hover:underline transition-colors">
              Ro'yxatdan o'ting
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
