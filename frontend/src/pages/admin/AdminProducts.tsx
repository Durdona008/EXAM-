import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Package } from 'lucide-react';
import { productsApi } from '../../api/products.api';
import { categoriesApi } from '../../api/categories.api';
import { adminApi } from '../../api/admin.api';
import { Product } from '../../types';
import Spinner from '../../components/ui/Spinner';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

interface ProductForm {
  name: string;
  description: string;
  price: number;
  categoryId: string;
  isAvailable: boolean;
  image?: string;
}

export default function AdminProducts() {
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-products', page],
    queryFn: () => productsApi.getAll({ page, limit: 10 }).then((r) => r.data.data),
  });

  const { data: catData } = useQuery({
    queryKey: ['categories-all'],
    queryFn: () => categoriesApi.getAll({ limit: 50 }).then((r) => r.data.data),
  });

  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } =
    useForm<ProductForm>();

  const openCreate = () => {
    reset({ isAvailable: true });
    setSelected(null);
    setImageFile(null);
    setImagePreview('');
    setModal('create');
  };

  const openEdit = (p: Product) => {
    setSelected(p);
    reset({
      name: p.name,
      description: p.description || '',
      price: p.price,
      categoryId: p.categoryId,
      isAvailable: p.isAvailable,
      image: p.image || '',
    });
    setImagePreview(p.image || '');
    setImageFile(null);
    setModal('edit');
  };

  const deleteMut = useMutation({
    mutationFn: (id: string) => productsApi.delete(id),
    onSuccess: () => { toast.success("O'chirildi"); qc.invalidateQueries({ queryKey: ['admin-products'] }); },
    onError: () => toast.error('Xatolik'),
  });

  const onSubmit = async (formData: ProductForm) => {
    try {
      let imageUrl = formData.image || '';
      if (imageFile) {
        const res = await adminApi.uploadProductImage(imageFile);
        imageUrl = res.data.data.imageUrl;
      }
      const payload = {
        name: formData.name,
        description: formData.description,
        price: Number(formData.price),
        categoryId: formData.categoryId,
        isAvailable: formData.isAvailable,
        ...(imageUrl && { image: imageUrl }),
      };
      if (modal === 'create') {
        await productsApi.create(payload);
        toast.success("Mahsulot yaratildi");
      } else if (selected) {
        await productsApi.update(selected.id, payload);
        toast.success('Yangilandi');
      }
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      setModal(null);
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : msg || 'Xatolik');
    }
  };

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const categories = catData?.data || [];
  const products = data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-100">Mahsulotlar</h1>
          <p className="text-stone-500 text-sm">{data?.meta?.total ?? 0} ta mahsulot</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold px-4 py-2.5 rounded-xl transition-all"
        >
          <Plus size={18} />
          Yangi mahsulot
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : (
        <div className="bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-800">
                {['Rasm', 'Nomi', 'Kategoriya', 'Narxi', 'Mavjud', 'Amal'].map((h) => (
                  <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-stone-800/30 transition-colors">
                  <td className="px-5 py-3">
                    <div className="w-10 h-10 bg-stone-800 rounded-lg overflow-hidden">
                      {p.image ? (
                        <img src={p.image} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-lg">☕</div>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-stone-200 line-clamp-1">{p.name}</p>
                    {p.description && <p className="text-xs text-stone-600 line-clamp-1">{p.description}</p>}
                  </td>
                  <td className="px-5 py-3 text-stone-400">{p.category?.name || '-'}</td>
                  <td className="px-5 py-3 text-amber-400 font-medium">{Number(p.price).toLocaleString()} so'm</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${p.isAvailable ? 'bg-green-900/40 text-green-400' : 'bg-red-900/40 text-red-400'}`}>
                      {p.isAvailable ? 'Ha' : "Yo'q"}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(p)} className="p-1.5 text-stone-400 hover:text-amber-400 hover:bg-stone-800 rounded-lg transition-colors">
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => { if (confirm("O'chirish?")) deleteMut.mutate(p.id); }}
                        className="p-1.5 text-stone-400 hover:text-red-400 hover:bg-stone-800 rounded-lg transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr><td colSpan={6} className="text-center py-10 text-stone-500">Mahsulotlar yo'q</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {data?.meta && <Pagination meta={data.meta} onPageChange={setPage} />}

      {/* Modal */}
      <Modal
        isOpen={!!modal}
        onClose={() => setModal(null)}
        title={modal === 'create' ? 'Yangi mahsulot' : 'Tahrirlash'}
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Image upload */}
          <div>
            <label className="block text-sm font-medium text-stone-300 mb-2">Rasm</label>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 bg-stone-800 rounded-xl overflow-hidden border border-stone-700 flex items-center justify-center">
                {imagePreview ? (
                  <img src={imagePreview} alt="" className="w-full h-full object-cover" />
                ) : (
                  <Package size={24} className="text-stone-600" />
                )}
              </div>
              <input type="file" accept="image/*" onChange={handleImage} className="text-sm text-stone-400 file:mr-3 file:py-1.5 file:px-4 file:rounded-lg file:border-0 file:bg-stone-800 file:text-stone-300 hover:file:bg-stone-700" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-300 mb-1.5">Nomi *</label>
              <input {...register('name', { required: true })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-300 mb-1.5">Narxi *</label>
              <input type="number" {...register('price', { required: true, min: 0 })} className="input-field" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-300 mb-1.5">Kategoriya *</label>
            <select {...register('categoryId', { required: true })} className="input-field">
              <option value="">Tanlang...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id} className="bg-stone-900">{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-300 mb-1.5">Tavsif</label>
            <textarea {...register('description')} rows={3} className="input-field resize-none" />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" {...register('isAvailable')} className="w-4 h-4 accent-amber-500" />
            <span className="text-sm text-stone-300">Mavjud</span>
          </label>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModal(null)} className="flex-1 py-2.5 border border-stone-700 text-stone-300 rounded-xl hover:bg-stone-800 transition-colors">
              Bekor
            </button>
            <button type="submit" disabled={isSubmitting} className="flex-1 bg-amber-500 hover:bg-amber-400 disabled:bg-stone-700 text-stone-950 font-semibold py-2.5 rounded-xl transition-all">
              {isSubmitting ? 'Yuklanmoqda...' : 'Saqlash'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
