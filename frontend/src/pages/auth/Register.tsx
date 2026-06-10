import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Coffee, Mail, Lock, Eye, EyeOff, User, AtSign } from 'lucide-react';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import { useState } from 'react';

interface RegisterForm {
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export default function Register() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [showPw, setShowPw] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>();

  const pw = watch('password');

  const onSubmit = async (data: RegisterForm) => {
    try {
      const res = await authApi.register({
        email: data.email,
        username: data.username,
        password: data.password,
      });
      const { user, accessToken, refreshToken } = res.data.data;
      setAuth(user, accessToken, refreshToken);
      toast.success("Muvaffaqiyatli ro'yxatdan o'tdingiz!");
      navigate('/');
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : msg || "Ro'yxatdan o'tishda xatolik");
    }
  };

  return (
    <div className="min-h-screen hero-bg flex">
      {/* Left */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-black/20 backdrop-blur-sm p-12 border-r border-white/10">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-9 h-9 bg-amber-500 rounded-xl flex items-center justify-center">
            <Coffee size={20} className="text-stone-950" />
          </div>
          <span className="font-display font-bold text-xl text-stone-100">
            Luna <span className="text-gradient">Brew</span>
          </span>
        </Link>

        <div className="space-y-6">
          {[
            { icon: '☕', title: 'Premium Qahva', desc: "Dunyo bo'ylab eng yaxshi donalardan" },
            { icon: '🚀', title: "Tez yetkazish", desc: "30 daqiqada eshigingizgacha" },
            { icon: '❤️', title: 'Sevimli taomlar', desc: "Har kuni yangi va mazali" },
          ].map((f) => (
            <div key={f.title} className="flex items-start gap-4">
              <span className="text-3xl">{f.icon}</span>
              <div>
                <p className="font-semibold text-stone-200">{f.title}</p>
                <p className="text-stone-500 text-sm">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="text-white/40 text-xs">© 2024 Luna Brew</p>
      </div>

      {/* Right */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-black/10">
        <div className="w-full max-w-sm">
          <Link to="/" className="flex items-center justify-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-amber-500 rounded-xl flex items-center justify-center">
              <Coffee size={18} className="text-stone-950" />
            </div>
            <span className="font-display font-bold text-xl">Luna Brew</span>
          </Link>

          <h1 className="font-display text-2xl font-bold text-white mb-1">Hisob yarating</h1>
          <p className="text-white/70 text-sm mb-8">Bizning jamoamizga qo'shiling</p>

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
              <label className="block text-sm font-medium text-white/85 mb-1.5">Foydalanuvchi nomi</label>
              <div className="relative">
                <AtSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  {...register('username', {
                    required: "Foydalanuvchi nomi majburiy",
                    minLength: { value: 3, message: 'Kamida 3 ta belgi' },
                    maxLength: { value: 20, message: "Ko'pi bilan 20 ta belgi" },
                    pattern: { value: /^[a-zA-Z0-9_]+$/, message: "Faqat harf, raqam va _" },
                  })}
                  placeholder="username_123"
                  className={`input-field pl-9 ${errors.username ? 'border-red-500' : ''}`}
                />
              </div>
              {errors.username && <p className="text-xs text-red-400 mt-1">{errors.username.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-white/85 mb-1.5">Parol</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type={showPw ? 'text' : 'password'}
                  {...register('password', {
                    required: 'Parol majburiy',
                    minLength: { value: 8, message: 'Kamida 8 ta belgi' },
                    pattern: {
                      value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).+$/,
                      message: 'Katta harf, kichik harf, raqam va maxsus belgi',
                    },
                  })}
                  placeholder="••••••••"
                  className={`input-field pl-9 pr-10 ${errors.password ? 'border-red-500' : ''}`}
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-300">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-white/85 mb-1.5">Parolni tasdiqlang</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="password"
                  {...register('confirmPassword', {
                    required: 'Tasdiqlash majburiy',
                    validate: (v) => v === pw || "Parollar mos emas",
                  })}
                  placeholder="••••••••"
                  className={`input-field pl-9 ${errors.confirmPassword ? 'border-red-500' : ''}`}
                />
              </div>
              {errors.confirmPassword && <p className="text-xs text-red-400 mt-1">{errors.confirmPassword.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-white hover:bg-stone-100 disabled:bg-white/30 text-stone-950 font-semibold py-3 rounded-xl transition-all active:scale-[0.98] mt-2 flex items-center justify-center gap-2 shadow-lg shadow-black/20"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-stone-700 border-t-stone-950 rounded-full animate-spin" />
              ) : (
                "Ro'yxatdan o'tish"
              )}
            </button>
          </form>

          <p className="text-center text-white/60 text-sm mt-6">
            Hisobingiz bormi?{' '}
            <Link to="/login" className="text-white font-semibold hover:underline transition-colors">
              Kirish
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
