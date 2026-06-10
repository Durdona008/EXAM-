import { X, ShoppingCart, Plus, Minus, Trash2, ArrowRight } from 'lucide-react';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { ordersApi } from '../../api/orders.api';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useState } from 'react';

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQuantity, clearCart, totalPrice, totalItems } =
    useCartStore();
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleOrder = async () => {
    if (!isAuthenticated) {
      closeCart();
      navigate('/login');
      return;
    }
    setLoading(true);
    try {
      await ordersApi.create({
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      });
      clearCart();
      closeCart();
      toast.success("Buyurtma muvaffaqiyatli qabul qilindi!");
      navigate('/orders');
    } catch {
      toast.error("Buyurtma berishda xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 z-40" onClick={closeCart} />
      )}

      {/* Drawer */}
      <div
        className={`fixed right-0 top-0 h-full w-full sm:w-96 bg-stone-900/95 backdrop-blur-xl border-l border-white/10 z-50 flex flex-col transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <ShoppingCart size={20} className="text-amber-400" />
            <h2 className="font-semibold text-stone-100">
              Savat
              {totalItems() > 0 && (
                <span className="ml-2 text-sm text-stone-400">({totalItems()} ta)</span>
              )}
            </h2>
          </div>
          <button
            onClick={closeCart}
            className="p-1.5 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <span className="text-6xl mb-4">🛒</span>
              <p className="text-white/70 font-medium">Savat bo'sh</p>
              <p className="text-white/40 text-sm mt-1">Menyudan mahsulot qo'shing</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.product.id}
                  className="flex gap-3 p-3 bg-white/8 rounded-xl border border-white/12"
                >
                  {/* Image */}
                  <div className="w-16 h-16 bg-white/10 rounded-lg overflow-hidden shrink-0">
                    {item.product.image ? (
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">
                        ☕
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-stone-100 line-clamp-1">
                      {item.product.name}
                    </p>
                    <p className="text-sm text-amber-400 font-semibold mt-0.5">
                      {(Number(item.product.price) * item.quantity).toLocaleString()} so'm
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="w-6 h-6 bg-white/15 hover:bg-white/25 rounded-md flex items-center justify-center text-white transition-colors"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-sm font-medium w-5 text-center text-white">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          className="w-6 h-6 bg-white/15 hover:bg-white/25 rounded-md flex items-center justify-center text-white transition-colors"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.product.id)}
                        className="text-stone-500 hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-5 py-4 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-white/70">Jami:</span>
              <span className="text-xl font-bold text-white">
                {totalPrice().toLocaleString()} so'm
              </span>
            </div>
            <button
              onClick={handleOrder}
              disabled={loading}
              className="w-full bg-white hover:bg-stone-100 disabled:bg-white/30 text-stone-950 font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-black/20"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-stone-700 border-t-stone-950 rounded-full animate-spin" />
              ) : (
                <>
                  Buyurtma berish
                  <ArrowRight size={18} />
                </>
              )}
            </button>
            <button
              onClick={clearCart}
              className="w-full text-sm text-white/50 hover:text-red-300 transition-colors"
            >
              Savatni tozalash
            </button>
          </div>
        )}
      </div>
    </>
  );
}
