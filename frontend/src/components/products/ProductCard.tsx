import { ShoppingCart, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Product } from '../../types';
import { useCartStore } from '../../store/cartStore';
import toast from 'react-hot-toast';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addItem, openCart } = useCartStore();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!product.isAvailable) return;
    addItem(product);
    openCart();
    toast.success(`${product.name} savatga qo'shildi`);
  };

  return (
    <Link to={`/menu/${product.id}`} className="group block">
      <div className="card-hover h-full flex flex-col">
        {/* Image */}
        <div className="relative aspect-[4/3] bg-stone-800 overflow-hidden">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-stone-800 to-stone-900">
              <span className="text-5xl opacity-30">☕</span>
            </div>
          )}
          {!product.isAvailable && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="text-sm font-medium text-stone-300 bg-stone-900/80 px-3 py-1 rounded-full">
                Mavjud emas
              </span>
            </div>
          )}
          {product.category && (
            <div className="absolute top-3 left-3">
              <span className="text-xs font-medium bg-stone-900/80 text-amber-400 px-2.5 py-1 rounded-full border border-stone-700/50">
                {product.category.name}
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col flex-1">
          <h3 className="font-semibold text-stone-100 group-hover:text-amber-400 transition-colors line-clamp-1">
            {product.name}
          </h3>
          {product.description && (
            <p className="text-stone-500 text-sm mt-1 line-clamp-2 flex-1">
              {product.description}
            </p>
          )}

          {/* Rating */}
          {product.averageRating !== undefined && product._count?.reviews ? (
            <div className="flex items-center gap-1.5 mt-2">
              <Star size={13} className="text-amber-400 fill-amber-400" />
              <span className="text-xs text-stone-400">
                {product.averageRating.toFixed(1)} ({product._count.reviews})
              </span>
            </div>
          ) : null}

          <div className="flex items-center justify-between mt-4">
            <span className="text-lg font-bold text-amber-400">
              {Number(product.price).toLocaleString()} so'm
            </span>
            <button
              onClick={handleAddToCart}
              disabled={!product.isAvailable}
              className="w-9 h-9 bg-amber-500 hover:bg-amber-400 disabled:bg-stone-700 disabled:cursor-not-allowed text-stone-950 disabled:text-stone-500 rounded-xl flex items-center justify-center transition-all active:scale-95 group-hover:shadow-lg group-hover:shadow-amber-900/30"
            >
              <ShoppingCart size={16} />
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}
