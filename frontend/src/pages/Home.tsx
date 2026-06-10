import { Link } from 'react-router-dom';
import { ArrowRight, Star, Clock, Award, MapPin, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { categoriesApi } from '../api/categories.api';
import { productsApi } from '../api/products.api';
import ProductCard from '../components/products/ProductCard';
import Spinner from '../components/ui/Spinner';

export default function Home() {
  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll({ limit: 6 }).then((r) => r.data.data),
  });

  const { data: productsData } = useQuery({
    queryKey: ['featured-products'],
    queryFn: () =>
      productsApi.getAll({ limit: 8, isAvailable: true, sort: 'newest' }).then((r) => r.data.data),
  });

  const categories = catData?.data || [];
  const products = productsData?.data || [];

  return (
    <div className="overflow-hidden">
      {/* ── Hero ── */}
      <section className="relative min-h-screen flex items-center">
        {/* Background */}
        <div className="absolute inset-0 hero-bg" />
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-amber-600/5 rounded-full blur-3xl animate-pulse-slow" />
          <div className="absolute bottom-1/3 left-1/3 w-64 h-64 bg-orange-800/5 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }} />
        </div>

        <div className="relative section-container pt-24 pb-20 w-full">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-full px-4 py-1.5 mb-8">
              <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
              <span className="text-amber-400 text-sm font-medium">Toshkentning eng yaxshi qahvaxonasi</span>
            </div>

            <h1 className="font-display text-5xl md:text-7xl font-bold text-stone-100 leading-tight mb-6">
              Har finjon{' '}
              <span className="text-gradient italic">qahvada</span>
              <br />
              bir hikoya
            </h1>

            <p className="text-stone-400 text-lg md:text-xl max-w-xl leading-relaxed mb-10">
              Premium sifatli qahva donalaridan tayyorlangan ichimliklar va shirinliklarimizni tatib ko'ring.
              Har kungi hayotingizni boyiting.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold px-8 py-4 rounded-2xl transition-all active:scale-95 shadow-xl shadow-amber-900/30 hover:shadow-amber-800/50 hover:-translate-y-0.5"
              >
                Menyuni ko'rish
                <ArrowRight size={18} />
              </Link>
              <Link
                to="/reservation"
                className="inline-flex items-center gap-2 border border-stone-700 text-stone-300 hover:text-amber-400 hover:border-amber-500/50 font-medium px-8 py-4 rounded-2xl transition-all hover:bg-stone-800/50"
              >
                Stol bron qilish
              </Link>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-8 mt-14">
              {[
                { value: '500+', label: 'Har kunlik mehmon' },
                { value: '4.9★', label: 'Mijoz baholari' },
                { value: '7', label: 'Yil tajriba' },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-2xl font-bold text-amber-400">{stat.value}</p>
                  <p className="text-stone-500 text-sm">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-40">
          <div className="w-px h-8 bg-gradient-to-b from-transparent to-stone-500" />
          <div className="w-1.5 h-1.5 bg-stone-500 rounded-full animate-bounce" />
        </div>
      </section>

      {/* ── Why us ── */}
      <section className="py-20 bg-stone-900/30">
        <div className="section-container">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              {
                icon: <Award className="text-amber-400" size={28} />,
                title: 'Premium sifat',
                text: "Eng yaxshi qahva donalari — Efiopiya, Braziliya va Kolumbiyadan.",
              },
              {
                icon: <Clock className="text-amber-400" size={28} />,
                title: 'Tez yetkazib berish',
                text: "Buyurtma berasiz — 30 daqiqada eshigingizga yetkazib beramiz.",
              },
              {
                icon: <MapPin className="text-amber-400" size={28} />,
                title: 'Qulay joylashuv',
                text: "Shahar markazida, qulay parkovka va shinam muhit bilan.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex flex-col items-start gap-4 p-6 bg-stone-900 border border-stone-800 rounded-2xl hover:border-stone-700 transition-all"
              >
                <div className="w-12 h-12 bg-amber-500/10 rounded-xl flex items-center justify-center">
                  {item.icon}
                </div>
                <div>
                  <h3 className="font-semibold text-stone-100 mb-1">{item.title}</h3>
                  <p className="text-stone-500 text-sm leading-relaxed">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Categories ── */}
      {categories.length > 0 && (
        <section className="py-20">
          <div className="section-container">
            <div className="flex items-end justify-between mb-10">
              <div>
                <h2 className="section-title">Kategoriyalar</h2>
                <p className="text-stone-400 mt-2">O'zingizga yoqqanini tanlang</p>
              </div>
              <Link
                to="/menu"
                className="hidden sm:flex items-center gap-1 text-amber-400 hover:text-amber-300 text-sm font-medium transition-colors"
              >
                Barchasi <ChevronRight size={16} />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/menu?categoryId=${cat.id}`}
                  className="group flex flex-col items-center gap-3 p-5 bg-stone-900 border border-stone-800 rounded-2xl hover:border-amber-500/40 hover:bg-stone-800/80 transition-all"
                >
                  <div className="w-14 h-14 bg-stone-800 rounded-xl overflow-hidden flex items-center justify-center">
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <span className="text-2xl">☕</span>
                    )}
                  </div>
                  <span className="text-sm font-medium text-stone-300 group-hover:text-amber-400 transition-colors text-center">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Featured products ── */}
      <section className="py-20 bg-stone-900/20">
        <div className="section-container">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2 className="section-title">Ommabop ichimliklar</h2>
              <p className="text-stone-400 mt-2">Mijozlarimiz sevib ichadigan taomlar</p>
            </div>
            <Link
              to="/menu"
              className="hidden sm:flex items-center gap-1 text-amber-400 hover:text-amber-300 text-sm font-medium transition-colors"
            >
              Barchasini ko'rish <ChevronRight size={16} />
            </Link>
          </div>

          {products.length === 0 ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          <div className="mt-8 text-center sm:hidden">
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 text-amber-400 hover:text-amber-300 text-sm font-medium"
            >
              Barchasini ko'rish <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Reservation CTA ── */}
      <section className="py-20">
        <div className="section-container">
          <div className="relative overflow-hidden bg-gradient-to-br from-amber-900/30 via-stone-900 to-stone-950 border border-amber-800/20 rounded-3xl p-10 md:p-16 text-center">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(180,83,9,0.1)_0%,transparent_70%)]" />
            <div className="relative">
              <div className="text-5xl mb-6">☕</div>
              <h2 className="section-title mb-4">Stol band qiling</h2>
              <p className="text-stone-400 max-w-lg mx-auto mb-8">
                Do'stlar, oila yoki biznes uchrashuvi — biz har qanday tashrif uchun tayyormiz.
                Oldindan bron qilib, o'zingizning joyingizni ta'minlang.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  to="/reservation"
                  className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold px-8 py-4 rounded-2xl transition-all active:scale-95 shadow-xl shadow-amber-900/30"
                >
                  Hozir bron qilish
                  <ArrowRight size={18} />
                </Link>
              </div>
              <div className="flex flex-wrap justify-center gap-6 mt-10">
                {[
                  { icon: <Star size={16} className="text-amber-400" />, text: 'Bepul bron' },
                  { icon: <Clock size={16} className="text-amber-400" />, text: '30 daqiqadan bron' },
                  { icon: <Award size={16} className="text-amber-400" />, text: 'Maxsus xizmat' },
                ].map((f) => (
                  <div key={f.text} className="flex items-center gap-2 text-stone-400 text-sm">
                    {f.icon}
                    {f.text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
