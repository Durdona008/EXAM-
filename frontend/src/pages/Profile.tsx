import { useForm } from 'react-hook-form';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../api/auth.api';
import { User, Lock, Mail, AtSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { useState } from 'react';
import { api } from '../api/axios';
import { ApiResponse, User as UserType } from '../types';

export default function Profile() {
  const { user, setUser } = useAuthStore();
  const [pwTab, setPwTab] = useState(false);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      username: user?.username || '',
    },
  });

  const {
    register: regPw,
    handleSubmit: handlePw,
    reset: resetPw,
    formState: { isSubmitting: pwSubmitting },
  } = useForm<{ currentPassword: string; newPassword: string }>();

  const onSave = async (data: { firstName: string; lastName: string; username: string }) => {
    try {
      const res = await api.patch<ApiResponse<UserType>>('/users/me', data);
      setUser(res.data.data);
      toast.success('Profil yangilandi');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Xatolik');
    }
  };

  const onChangePw = async (data: { currentPassword: string; newPassword: string }) => {
    try {
      await authApi.changePassword(data);
      toast.success("Parol o'zgartirildi");
      resetPw();
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : msg || 'Xatolik');
    }
  };

  return (
    <div className="min-h-screen pt-20">
      <div className="section-container py-12 max-w-2xl mx-auto">
        {/* Avatar header */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-24 h-24 bg-amber-500/20 border-2 border-amber-500/30 rounded-2xl flex items-center justify-center mb-4">
            <span className="text-4xl font-bold text-amber-400">
              {(user?.firstName?.[0] || user?.username?.[0] || 'U').toUpperCase()}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-stone-100">
            {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user?.username}
          </h1>
          <p className="text-stone-500 text-sm mt-1">{user?.email}</p>
          <span className={`mt-2 text-xs px-3 py-1 rounded-full font-medium ${
            user?.role === 'ADMIN' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' : 'bg-stone-800 text-stone-400'
          }`}>
            {user?.role}
          </span>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-stone-900 border border-stone-800 rounded-xl p-1 mb-8">
          {[
            { label: 'Profil', icon: <User size={15} /> },
            { label: 'Parol', icon: <Lock size={15} /> },
          ].map((tab, i) => (
            <button
              key={tab.label}
              onClick={() => setPwTab(i === 1)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                pwTab === (i === 1)
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-400 hover:text-stone-100'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {!pwTab ? (
          <form onSubmit={handleSubmit(onSave)} className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-semibold text-stone-100 mb-2">Shaxsiy ma'lumotlar</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-300 mb-1.5">Ism</label>
                <input {...register('firstName')} placeholder="Ism" className="input-field" />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-300 mb-1.5">Familiya</label>
                <input {...register('lastName')} placeholder="Familiya" className="input-field" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-300 mb-1.5 flex items-center gap-1">
                <AtSign size={13} /> Foydalanuvchi nomi
              </label>
              <input {...register('username')} placeholder="username" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-300 mb-1.5 flex items-center gap-1">
                <Mail size={13} /> Email
              </label>
              <input value={user?.email || ''} disabled className="input-field opacity-50 cursor-not-allowed" />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-amber-500 hover:bg-amber-400 disabled:bg-stone-700 text-stone-950 font-semibold py-3 rounded-xl transition-all"
            >
              {isSubmitting ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </form>
        ) : (
          <form onSubmit={handlePw(onChangePw)} className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-semibold text-stone-100 mb-2">Parolni o'zgartirish</h3>
            <div>
              <label className="block text-sm font-medium text-stone-300 mb-1.5">Joriy parol</label>
              <input
                type="password"
                {...regPw('currentPassword', { required: true })}
                placeholder="••••••••"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-300 mb-1.5">Yangi parol</label>
              <input
                type="password"
                {...regPw('newPassword', { required: true, minLength: 8 })}
                placeholder="Kamida 8 ta belgi"
                className="input-field"
              />
            </div>
            <button
              type="submit"
              disabled={pwSubmitting}
              className="w-full bg-amber-500 hover:bg-amber-400 disabled:bg-stone-700 text-stone-950 font-semibold py-3 rounded-xl transition-all"
            >
              {pwSubmitting ? 'Yuklanmoqda...' : "Parolni o'zgartirish"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
