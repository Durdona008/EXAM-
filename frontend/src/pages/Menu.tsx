import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { productsApi } from '../api/products.api';
import { categoriesApi } from '../api/categories.api';
import { ProductQuery } from '../types';
import ProductCard from '../components/products/ProductCard';
import ProductFilter from '../components/products/ProductFilter';
import Pagination from '../components/ui/Pagination';
import Spinner from '../components/ui/Spinner';

const DEFAULT_QUERY: ProductQuery = {
  page: 1,
  limit: 12,
  sort: 'newest',
};

export default function Menu() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState<ProductQuery>({
    ...DEFAULT_QUERY,
    categoryId: searchParams.get('categoryId') || undefined,
  });
  const [filterOpen, setFilterOpen] = useState(false);

  const { data: productsData, isLoading } = useQuery({
    queryKey: ['products', query],
    queryFn: () => productsApi.getAll(query).then((r) => r.data.data),
    placeholderData: (prev) => prev,
  });

  const { data: catData } = useQuery({
    queryKey: ['categories-all'],
    queryFn: () => categoriesApi.getAll({ limit: 50 }).then((r) => r.data.data),
  });

  const products = productsData?.data || [];
  const meta = productsData?.meta;
  const categories = catData?.data || [];

  const updateQuery = (updates: Partial<ProductQuery>) =>
    setQuery((prev) => ({ ...prev, ...updates }));

  const resetQuery = () => setQuery(DEFAULT_QUERY);

  return (
    <div className="pt-20 min-h-screen">
      {/* Hero bar */}
      <div className="bg-stone-900/50 border-b border-stone-800">
        <div className="section-container py-8">
          <h1 className="section-title">Bizning Menyu</h1>
          <p className="text-stone-400 mt-1">
            {meta ? `${meta.total} ta mahsulot` : 'Yuklanmoqda...'}
          </p>
        </div>
      </div>

      <div className="section-container py-8">
        <div className="flex gap-8">
          {/* Sidebar filter – desktop */}
          <aside className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-24 bg-stone-900 border border-stone-800 rounded-2xl p-5">
              <ProductFilter
                query={query}
                categories={categories}
                onChange={updateQuery}
                onReset={resetQuery}
              />
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Mobile filter toggle */}
            <div className="flex items-center justify-between mb-5 lg:hidden">
              <p className="text-stone-400 text-sm">{meta?.total ?? 0} ta natija</p>
              <button
                onClick={() => setFilterOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-stone-800 border border-stone-700 rounded-xl text-sm text-stone-300"
              >
                <SlidersHorizontal size={16} />
                Filtrlar
              </button>
            </div>

            {isLoading ? (
              <div className="flex justify-center py-20">
                <Spinner size="lg" />
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-20">
                <span className="text-5xl">🔍</span>
                <p className="text-stone-400 mt-4 font-medium">Mahsulot topilmadi</p>
                <button
                  onClick={resetQuery}
                  className="mt-4 text-amber-400 hover:text-amber-300 text-sm"
                >
                  Filtrlarni tozalash
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                {meta && (
                  <Pagination
                    meta={meta}
                    onPageChange={(p) => updateQuery({ page: p })}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filter drawer */}
      {filterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setFilterOpen(false)} />
          <div className="relative ml-auto w-80 h-full bg-stone-900 border-l border-stone-800 p-5 overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <span className="font-semibold text-stone-100">Filtrlar</span>
              <button onClick={() => setFilterOpen(false)}>
                <X size={20} className="text-stone-400" />
              </button>
            </div>
            <ProductFilter
              query={query}
              categories={categories}
              onChange={(u) => { updateQuery(u); }}
              onReset={() => { resetQuery(); setFilterOpen(false); }}
            />
            <button
              onClick={() => setFilterOpen(false)}
              className="w-full mt-6 bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold py-3 rounded-xl"
            >
              Qo'llash
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
