import { useForm } from 'react-hook-form';
import { reservationsApi } from '../api/reservations.api';
import { CalendarCheck, Users, Phone, User, Clock, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { useState } from 'react';

interface ReservationForm {
  fullName: string;
  phone: string;
  email?: string;
  guestsCount: number;
  reservationDate: string;
  reservationTime: string;
  specialRequest?: string;
}

const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
];

export default function Reservation() {
  const [success, setSuccess] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ReservationForm>({ defaultValues: { guestsCount: 2 } });

  const selectedTime = watch('reservationTime');

  const onSubmit = async (data: ReservationForm) => {
    try {
      await reservationsApi.create(data);
      setSuccess(true);
      reset();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Bron qilishda xatolik yuz berdi';
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="w-20 h-20 bg-green-500/10 border border-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">✅</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-stone-100 mb-3">
            Bron muvaffaqiyatli!
          </h2>
          <p className="text-stone-400 mb-8">
            Sizning broningiz qabul qilindi. Tez orada siz bilan bog'lanamiz.
          </p>
          <button
            onClick={() => setSuccess(false)}
            className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold px-8 py-3 rounded-xl transition-all"
          >
            Yana bron qilish
          </button>
        </div>
      </div>
    );
  }

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="min-h-screen pt-20">
      {/* Hero */}
      <div className="relative py-16 bg-gradient-to-b from-amber-900/10 to-transparent border-b border-stone-900">
        <div className="section-container text-center">
          <div className="inline-flex w-16 h-16 bg-amber-500/10 border border-amber-500/20 rounded-2xl items-center justify-center mb-4 mx-auto">
            <CalendarCheck size={30} className="text-amber-400" />
          </div>
          <h1 className="section-title mb-3">Stol bron qilish</h1>
          <p className="text-stone-400 max-w-md mx-auto">
            Maxsus kechani yoki oddiy tashrif uchun — joyingizni oldindan band qiling.
          </p>
        </div>
      </div>

      <div className="section-container py-12">
        <div className="max-w-2xl mx-auto">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Personal info */}
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6">
              <h3 className="font-semibold text-stone-100 mb-5 flex items-center gap-2">
                <User size={18} className="text-amber-400" />
                Shaxsiy ma'lumotlar
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-300 mb-1.5">
                    To'liq ism <span className="text-red-400">*</span>
                  </label>
                  <input
                    {...register('fullName', { required: "Ism majburiy" })}
                    placeholder="Ismingiz va familiyangiz"
                    className="input-field"
                  />
                  {errors.fullName && (
                    <p className="text-xs text-red-400 mt-1">{errors.fullName.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-300 mb-1.5">
                    Telefon <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                    <input
                      {...register('phone', { required: "Telefon majburiy" })}
                      placeholder="+998 90 123 45 67"
                      className="input-field pl-9"
                    />
                  </div>
                  {errors.phone && (
                    <p className="text-xs text-red-400 mt-1">{errors.phone.message}</p>
                  )}
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-stone-300 mb-1.5">
                  Email (ixtiyoriy — tasdiqlash uchun)
                </label>
                <input
                  type="email"
                  {...register('email')}
                  placeholder="sizning@email.uz"
                  className="input-field"
                />
              </div>
            </div>

            {/* Reservation details */}
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6">
              <h3 className="font-semibold text-stone-100 mb-5 flex items-center gap-2">
                <CalendarCheck size={18} className="text-amber-400" />
                Bron ma'lumotlari
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-stone-300 mb-1.5">
                    Sana <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="date"
                    min={today}
                    {...register('reservationDate', { required: "Sana majburiy" })}
                    className="input-field"
                  />
                  {errors.reservationDate && (
                    <p className="text-xs text-red-400 mt-1">{errors.reservationDate.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-300 mb-1.5">
                    <span className="flex items-center gap-1">
                      <Users size={14} />
                      Mehmonlar soni <span className="text-red-400">*</span>
                    </span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    {...register('guestsCount', {
                      required: "Majburiy",
                      min: { value: 1, message: 'Kamida 1' },
                      max: { value: 20, message: "Ko'pi bilan 20" },
                    })}
                    className="input-field"
                  />
                  {errors.guestsCount && (
                    <p className="text-xs text-red-400 mt-1">{errors.guestsCount.message}</p>
                  )}
                </div>
              </div>

              {/* Time picker */}
              <div>
                <label className="block text-sm font-medium text-stone-300 mb-3 flex items-center gap-1">
                  <Clock size={14} />
                  Vaqt <span className="text-red-400">*</span>
                </label>
                <input
                  type="hidden"
                  {...register('reservationTime', { required: "Vaqt majburiy" })}
                />
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {TIME_SLOTS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setValue('reservationTime', t, { shouldValidate: true })}
                      className={`py-2 rounded-xl text-sm font-medium transition-all ${
                        selectedTime === t
                          ? 'bg-amber-500 text-stone-950'
                          : 'bg-stone-800 text-stone-400 hover:text-stone-100 hover:bg-stone-700 border border-stone-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {errors.reservationTime && (
                  <p className="text-xs text-red-400 mt-2">{errors.reservationTime.message}</p>
                )}
              </div>
            </div>

            {/* Special request */}
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6">
              <h3 className="font-semibold text-stone-100 mb-4 flex items-center gap-2">
                <FileText size={18} className="text-amber-400" />
                Maxsus so'rov (ixtiyoriy)
              </h3>
              <textarea
                {...register('specialRequest')}
                rows={3}
                placeholder="Allergiya, tug'ilgan kun, alohida stol — nima bo'lsa yozing..."
                className="input-field resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-amber-500 hover:bg-amber-400 disabled:bg-stone-700 text-stone-950 font-semibold py-4 rounded-2xl text-lg transition-all active:scale-[0.98] shadow-xl shadow-amber-900/30 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-stone-700 border-t-stone-950 rounded-full animate-spin" />
              ) : (
                <>
                  <CalendarCheck size={20} />
                  Bron qilish
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
