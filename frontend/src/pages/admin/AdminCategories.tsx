import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Tag } from 'lucide-react';
import { categoriesApi } from '../../api/categories.api';
import { Category } from '../../types';
import Spinner from '../../components/ui/Spinner';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

interface CatForm {
  name: string;
}

export default function AdminCategories() {
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [selected, setSelected] = useState<Category | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-categories', page],
    queryFn: () => categoriesApi.getAll({ page, limit: 10 }).then((r) => r.data.data),
  });

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<CatForm>();

  const deleteMut = useMutation({
    mutationFn: (id: string) => categoriesApi.delete(id),
    onSuccess: () => { toast.success("O'chirildi"); qc.invalidateQueries({ queryKey: ['admin-categories'] }); },
    onError: () => toast.error('Xatolik'),
  });

  const openCreate = () => {
    reset({ name: '' });
    setSelected(null);
    setImageFile(null);
    setImagePreview('');
    setModal('create');
  };

  const openEdit = (c: Category) => {
    setSelected(c);
    reset({ name: c.name });
    setImagePreview(c.image || '');
    setImageFile(null);
    setModal('edit');
  };

  const onSubmit = async (formData: CatForm) => {
    try {
      let imageUrl = selected?.image || '';
      if (imageFile) {
        const res = await categoriesApi.uploadImage(imageFile);
        imageUrl = res.data.data.imageUrl;
      }
      if (modal === 'create') {
        await categoriesApi.create({ name: formData.name, image: imageUrl || undefined });
        toast.success('Kategoriya yaratildi');
      } else if (selected) {
        await categoriesApi.update(selected.id, { name: formData.name, image: imageUrl || undefined });
        toast.success('Yangilandi');
      }
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      qc.invalidateQueries({ queryKey: ['categories'] });
      setModal(null);
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : msg || 'Xatolik');
    }
  };

  const categories = data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-100">Kategoriyalar</h1>
          <p className="text-stone-500 text-sm">{data?.meta?.total ?? 0} ta kategoriya</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold px-4 py-2.5 rounded-xl transition-all"
        >
          <Plus size={18} />
          Yangi kategoriya
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <div key={cat.id} className="bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden hover:border-stone-700 transition-all group">
              <div className="aspect-video bg-stone-800 overflow-hidden">
                {cat.image ? (
                  <img src={cat.image} alt={cat.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Tag size={32} className="text-stone-700" />
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-stone-200 mb-1">{cat.name}</h3>
                {cat._count && (
                  <p className="text-xs text-stone-500">{cat._count.products} ta mahsulot</p>
                )}
                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={() => openEdit(cat)}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs text-stone-400 hover:text-amber-400 hover:bg-stone-800 rounded-lg transition-colors"
                  >
                    <Pencil size={13} />
                    Tahrirlash
                  </button>
                  <button
                    onClick={() => { if (confirm("O'chirish?")) deleteMut.mutate(cat.id); }}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs text-stone-400 hover:text-red-400 hover:bg-stone-800 rounded-lg transition-colors"
                  >
                    <Trash2 size={13} />
                    O'chirish
                  </button>
                </div>
              </div>
            </div>
          ))}
          {categories.length === 0 && (
            <div className="col-span-full text-center py-20 text-stone-500">Kategoriyalar yo'q</div>
          )}
        </div>
      )}
      {data?.meta && <Pagination meta={data.meta} onPageChange={setPage} />}

      <Modal isOpen={!!modal} onClose={() => setModal(null)} title={modal === 'create' ? 'Yangi kategoriya' : 'Tahrirlash'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-300 mb-2">Rasm</label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-stone-800 rounded-xl overflow-hidden border border-stone-700 flex items-center justify-center">
                {imagePreview ? (
                  <img src={imagePreview} alt="" className="w-full h-full object-cover" />
                ) : (
                  <Tag size={20} className="text-stone-600" />
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) { setImageFile(f); setImagePreview(URL.createObjectURL(f)); }
                }}
                className="text-sm text-stone-400 file:mr-3 file:py-1.5 file:px-4 file:rounded-lg file:border-0 file:bg-stone-800 file:text-stone-300 hover:file:bg-stone-700"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-300 mb-1.5">Nomi *</label>
            <input {...register('name', { required: true })} placeholder="Kategoriya nomi" className="input-field" />
          </div>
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
