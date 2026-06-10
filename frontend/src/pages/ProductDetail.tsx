import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShoppingCart, Star, ArrowLeft, Plus, Minus } from 'lucide-react';
import { productsApi } from '../api/products.api';
import { reviewsApi } from '../api/reviews.api';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import Spinner from '../components/ui/Spinner';
import toast from 'react-hot-toast';
import { useState } from 'react';
import { format } from 'date-fns';

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const { addItem, openCart, items, updateQuantity } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [hoverRating, setHoverRating] = useState(0);

  const { data: productData, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productsApi.getById(id!).then((r) => r.data.data),
    enabled: !!id,
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['reviews', id],
    queryFn: () => reviewsApi.getByProduct(id!).then((r) => r.data.data),
    enabled: !!id,
  });

  const createReview = useMutation({
    mutationFn: () => reviewsApi.create({ productId: id!, rating, comment }),
    onSuccess: () => {
      toast.success("Sharh qo'shildi");
      setComment('');
      setRating(5);
      queryClient.invalidateQueries({ queryKey: ['reviews', id] });
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const product = productData;
  const cartItem = items.find((i) => i.product.id === product?.id);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-20">
        <div className="text-center">
          <p className="text-stone-400">Mahsulot topilmadi</p>
          <Link to="/menu" className="text-amber-400 mt-2 block">← Menyuga qaytish</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20">
      <div className="section-container py-8">
        {/* Back */}
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 text-stone-400 hover:text-amber-400 text-sm mb-8 transition-colors"
        >
          <ArrowLeft size={16} />
          Menyuga qaytish
        </Link>

        {/* Product */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-16">
          {/* Image */}
          <div className="aspect-square bg-stone-900 rounded-3xl overflow-hidden border border-stone-800">
            {product.image ? (
              <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-9xl opacity-20">☕</div>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-col">
            {product.category && (
              <span className="inline-flex text-xs font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-full px-3 py-1 mb-4 w-fit">
                {product.category.name}
              </span>
            )}
            <h1 className="font-display text-3xl md:text-4xl font-bold text-stone-100 mb-3">
              {product.name}
            </h1>

            {reviewsData && reviewsData.averageRating > 0 && (
              <div className="flex items-center gap-2 mb-4">
                <div className="flex">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      size={16}
                      className={i < Math.round(reviewsData.averageRating) ? 'text-amber-400 fill-amber-400' : 'text-stone-600'}
                    />
                  ))}
                </div>
                <span className="text-stone-400 text-sm">
                  {reviewsData.averageRating.toFixed(1)} ({reviewsData.data?.length || 0} sharh)
                </span>
              </div>
            )}

            {product.description && (
              <p className="text-stone-400 leading-relaxed mb-6">{product.description}</p>
            )}

            <div className="mt-auto">
              <div className="flex items-center justify-between mb-6">
                <span className="text-3xl font-bold text-amber-400">
                  {Number(product.price).toLocaleString()} so'm
                </span>
                {!product.isAvailable && (
                  <span className="text-sm text-red-400 bg-red-900/20 px-3 py-1 rounded-full">
                    Mavjud emas
                  </span>
                )}
              </div>

              {product.isAvailable && (
                <div className="flex items-center gap-4">
                  {cartItem ? (
                    <div className="flex items-center gap-3 bg-stone-800 rounded-xl px-4 py-3 border border-stone-700">
                      <button
                        onClick={() => updateQuantity(product.id, cartItem.quantity - 1)}
                        className="text-stone-300 hover:text-amber-400"
                      >
                        <Minus size={18} />
                      </button>
                      <span className="font-semibold w-8 text-center">{cartItem.quantity}</span>
                      <button
                        onClick={() => updateQuantity(product.id, cartItem.quantity + 1)}
                        className="text-stone-300 hover:text-amber-400"
                      >
                        <Plus size={18} />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => { addItem(product); openCart(); toast.success("Savatga qo'shildi"); }}
                      className="flex-1 flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold py-4 rounded-2xl transition-all active:scale-[0.98] shadow-lg shadow-amber-900/30"
                    >
                      <ShoppingCart size={20} />
                      Savatga qo'shish
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Reviews */}
        <div>
          <h2 className="section-title mb-8">Sharhlar</h2>

          {/* Stats */}
          {reviewsData && reviewsData.averageRating > 0 && (
            <div className="flex items-center gap-8 p-6 bg-stone-900 border border-stone-800 rounded-2xl mb-8">
              <div className="text-center">
                <p className="text-5xl font-bold text-amber-400">{reviewsData.averageRating.toFixed(1)}</p>
                <div className="flex mt-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={14} className={i < Math.round(reviewsData.averageRating) ? 'text-amber-400 fill-amber-400' : 'text-stone-600'} />
                  ))}
                </div>
                <p className="text-stone-500 text-xs mt-1">{reviewsData.data?.length || 0} sharh</p>
              </div>
              <div className="flex-1 space-y-1.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = reviewsData.ratingDistribution?.[star] || 0;
                  const total = reviewsData.data?.length || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={star} className="flex items-center gap-2">
                      <span className="text-xs text-stone-500 w-4">{star}</span>
                      <Star size={10} className="text-amber-400 fill-amber-400" />
                      <div className="flex-1 h-1.5 bg-stone-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-stone-600 w-6">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add review */}
          {isAuthenticated && (
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 mb-8">
              <h3 className="font-semibold text-stone-100 mb-4">Sharh qoldiring</h3>
              <div className="flex gap-1 mb-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <button
                    key={i}
                    onMouseEnter={() => setHoverRating(i + 1)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(i + 1)}
                  >
                    <Star
                      size={24}
                      className={i < (hoverRating || rating) ? 'text-amber-400 fill-amber-400' : 'text-stone-600'}
                    />
                  </button>
                ))}
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Izohlang (ixtiyoriy)..."
                rows={3}
                className="w-full bg-stone-800 border border-stone-700 rounded-xl px-4 py-3 text-stone-100 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-none mb-4"
              />
              <button
                onClick={() => createReview.mutate()}
                disabled={createReview.isPending}
                className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold px-6 py-2.5 rounded-xl transition-all disabled:opacity-50"
              >
                {createReview.isPending ? 'Yuklanmoqda...' : 'Yuborish'}
              </button>
            </div>
          )}

          {/* List */}
          <div className="space-y-4">
            {(reviewsData?.data || []).map((review) => (
              <div key={review.id} className="bg-stone-900 border border-stone-800 rounded-2xl p-5">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-amber-500/20 rounded-full flex items-center justify-center text-sm font-bold text-amber-400">
                      {(review.user?.firstName?.[0] || review.user?.username?.[0] || 'U').toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-stone-200">
                        {review.user?.firstName || review.user?.username || 'Foydalanuvchi'}
                      </p>
                      <p className="text-xs text-stone-600">{format(new Date(review.createdAt), 'dd.MM.yyyy')}</p>
                    </div>
                  </div>
                  <div className="flex">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={13} className={i < review.rating ? 'text-amber-400 fill-amber-400' : 'text-stone-700'} />
                    ))}
                  </div>
                </div>
                {review.comment && <p className="text-stone-400 text-sm">{review.comment}</p>}
              </div>
            ))}
            {!reviewsData?.data?.length && (
              <p className="text-stone-500 text-center py-8">Hali sharh yo'q. Birinchi sharh qoldiring!</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
