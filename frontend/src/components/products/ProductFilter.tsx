import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Category, ProductQuery } from '../../types';

interface ProductFilterProps {
  query: ProductQuery;
  categories: Category[];
  onChange: (q: Partial<ProductQuery>) => void;
  onReset: () => void;
}

const SORT_OPTIONS = [
  { value: 'newest', label: "Yangi avval" },
  { value: 'oldest', label: 'Eski avval' },
  { value: 'price_asc', label: "Arzon avval" },
  { value: 'price_desc', label: "Qimmat avval" },
];

export default function ProductFilter({ query, categories, onChange, onReset }: ProductFilterProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-stone-300">
          <SlidersHorizontal size={16} />
          <span className="text-sm font-medium">Filtrlar</span>
        </div>
        <button
          onClick={onReset}
          className="text-xs text-stone-500 hover:text-amber-400 flex items-center gap-1 transition-colors"
        >
          <X size={12} />
          Tozalash
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
        <input
          type="text"
          placeholder="Qidirish..."
          value={query.search || ''}
          onChange={(e) => onChange({ search: e.target.value, page: 1 })}
          className="w-full pl-9 pr-4 py-2.5 bg-stone-900 border border-stone-700 rounded-xl text-sm text-stone-100 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
        />
      </div>

      {/* Categories */}
      <div>
        <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3">
          Kategoriya
        </p>
        <div className="space-y-1">
          <button
            onClick={() => onChange({ categoryId: undefined, page: 1 })}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all ${
              !query.categoryId
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                : 'text-stone-400 hover:text-stone-100 hover:bg-stone-800'
            }`}
          >
            Barchasi
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => onChange({ categoryId: cat.id, page: 1 })}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all flex items-center justify-between ${
                query.categoryId === cat.id
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                  : 'text-stone-400 hover:text-stone-100 hover:bg-stone-800'
              }`}
            >
              <span>{cat.name}</span>
              {cat._count && (
                <span className="text-xs text-stone-600">{cat._count.products}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Price range */}
      <div>
        <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3">
          Narx (so'm)
        </p>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min"
            value={query.minPrice || ''}
            onChange={(e) => onChange({ minPrice: e.target.value ? Number(e.target.value) : undefined, page: 1 })}
            className="w-full px-3 py-2 bg-stone-900 border border-stone-700 rounded-xl text-sm text-stone-100 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
          />
          <input
            type="number"
            placeholder="Max"
            value={query.maxPrice || ''}
            onChange={(e) => onChange({ maxPrice: e.target.value ? Number(e.target.value) : undefined, page: 1 })}
            className="w-full px-3 py-2 bg-stone-900 border border-stone-700 rounded-xl text-sm text-stone-100 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Sort */}
      <div>
        <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3">
          Saralash
        </p>
        <select
          value={query.sort || 'newest'}
          onChange={(e) => onChange({ sort: e.target.value as ProductQuery['sort'], page: 1 })}
          className="w-full px-3 py-2.5 bg-stone-900 border border-stone-700 rounded-xl text-sm text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-stone-900">
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Availability */}
      <div>
        <label className="flex items-center gap-3 cursor-pointer">
          <div className="relative">
            <input
              type="checkbox"
              checked={query.isAvailable === true}
              onChange={(e) => onChange({ isAvailable: e.target.checked ? true : undefined, page: 1 })}
              className="sr-only"
            />
            <div
              className={`w-10 h-5 rounded-full transition-colors ${
                query.isAvailable ? 'bg-amber-500' : 'bg-stone-700'
              }`}
            >
              <div
                className={`w-4 h-4 bg-white rounded-full shadow transition-transform absolute top-0.5 ${
                  query.isAvailable ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </div>
          </div>
          <span className="text-sm text-stone-300">Faqat mavjudlar</span>
        </label>
      </div>
    </div>
  );
}
