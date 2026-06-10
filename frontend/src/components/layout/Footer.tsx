import { Link } from 'react-router-dom';
import { Coffee, MapPin, Phone, Mail, Instagram, Facebook } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-stone-950 border-t border-stone-900 pt-16 pb-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center">
                <Coffee size={22} className="text-stone-950" />
              </div>
              <span className="font-display font-bold text-2xl text-stone-100">
                Luna <span className="text-gradient">Brew</span>
              </span>
            </Link>
            <p className="text-stone-400 text-sm leading-relaxed max-w-xs">
              Har bir qahva finjonida — issiqlik, maroq va sifat. Sizning sevimli qahvaxonangiz.
            </p>
            <div className="flex items-center gap-3 mt-6">
              <a
                href="#"
                className="w-9 h-9 bg-stone-800 hover:bg-amber-500 rounded-lg flex items-center justify-center text-stone-400 hover:text-stone-950 transition-all"
              >
                <Instagram size={16} />
              </a>
              <a
                href="#"
                className="w-9 h-9 bg-stone-800 hover:bg-amber-500 rounded-lg flex items-center justify-center text-stone-400 hover:text-stone-950 transition-all"
              >
                <Facebook size={16} />
              </a>
            </div>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-stone-100 font-semibold mb-4">Sahifalar</h3>
            <ul className="space-y-2.5">
              {[
                { to: '/', label: 'Bosh sahifa' },
                { to: '/menu', label: 'Menyu' },
                { to: '/reservation', label: 'Stol bron qilish' },
                { to: '/orders', label: 'Buyurtmalar' },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-stone-400 hover:text-amber-400 text-sm transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-stone-100 font-semibold mb-4">Aloqa</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5 text-sm text-stone-400">
                <MapPin size={16} className="text-amber-500 mt-0.5 shrink-0" />
                <span>Toshkent sh., Chilonzor tumani, Bunyodkor ko'chasi 12</span>
              </li>
              <li className="flex items-center gap-2.5 text-sm text-stone-400">
                <Phone size={16} className="text-amber-500 shrink-0" />
                <a href="tel:+998901234567" className="hover:text-amber-400 transition-colors">
                  +998 90 123 45 67
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-sm text-stone-400">
                <Mail size={16} className="text-amber-500 shrink-0" />
                <a href="mailto:info@lunabrew.uz" className="hover:text-amber-400 transition-colors">
                  info@lunabrew.uz
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-stone-900 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-stone-600 text-sm">
            © {new Date().getFullYear()} Luna Brew. Barcha huquqlar himoyalangan.
          </p>
          <p className="text-stone-700 text-xs">
            Muhabbat bilan yaratildi ☕
          </p>
        </div>
      </div>
    </footer>
  );
}
