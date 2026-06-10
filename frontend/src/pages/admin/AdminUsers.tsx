import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api/admin.api';
import { UserRole } from '../../types';
import Spinner from '../../components/ui/Spinner';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Trash2, Shield, ToggleLeft, ToggleRight, User } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function AdminUsers() {
  const [page, setPage] = useState(1);
  const [roleModal, setRoleModal] = useState<{ id: string; currentRole: UserRole } | null>(null);
  const { user: currentUser } = useAuthStore();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', page],
    queryFn: () => adminApi.getUsers({ page, limit: 15 }).then((r) => r.data.data),
  });

  const toggleActive = useMutation({
    mutationFn: (id: string) => adminApi.toggleUserActive(id),
    onSuccess: () => { toast.success('Yangilandi'); qc.invalidateQueries({ queryKey: ['admin-users'] }); },
    onError: () => toast.error('Xatolik'),
  });

  const updateRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => adminApi.updateUserRole(id, role),
    onSuccess: () => {
      toast.success('Rol yangilandi');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      setRoleModal(null);
    },
    onError: () => toast.error('Xatolik'),
  });

  const deleteUser = useMutation({
    mutationFn: (id: string) => adminApi.deleteUser(id),
    onSuccess: () => { toast.success("O'chirildi"); qc.invalidateQueries({ queryKey: ['admin-users'] }); },
    onError: () => toast.error('Xatolik'),
  });

  const users = data?.data || [];

  const ROLE_COLORS: Record<UserRole, string> = {
    ADMIN: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    MODERATOR: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    USER: 'bg-stone-800 text-stone-400 border-stone-700',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-100">Foydalanuvchilar</h1>
        <p className="text-stone-500 text-sm">{data?.meta?.total ?? 0} ta foydalanuvchi</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : (
        <div className="bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-800">
                {['Foydalanuvchi', 'Email', 'Rol', 'Holat', 'Sana', 'Amallar'].map((h) => (
                  <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-stone-800/30 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-amber-500/20 rounded-full flex items-center justify-center text-xs font-bold text-amber-400">
                        {(u.firstName?.[0] || u.username?.[0] || 'U').toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-stone-200">{u.firstName ? `${u.firstName} ${u.lastName || ''}`.trim() : u.username}</p>
                        <p className="text-xs text-stone-600">@{u.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-stone-400">{u.email}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full border ${ROLE_COLORS[u.role]}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${u.isActive ? 'bg-green-900/40 text-green-400' : 'bg-red-900/40 text-red-400'}`}>
                      {u.isActive ? 'Faol' : 'Bloklangan'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-stone-500">{format(new Date(u.createdAt), 'dd.MM.yyyy')}</td>
                  <td className="px-5 py-3">
                    {u.id !== currentUser?.id && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setRoleModal({ id: u.id, currentRole: u.role })}
                          className="p-1.5 text-stone-400 hover:text-amber-400 hover:bg-stone-800 rounded-lg transition-colors"
                          title="Rolni o'zgartirish"
                        >
                          <Shield size={14} />
                        </button>
                        <button
                          onClick={() => toggleActive.mutate(u.id)}
                          className="p-1.5 text-stone-400 hover:text-blue-400 hover:bg-stone-800 rounded-lg transition-colors"
                          title={u.isActive ? 'Bloklash' : 'Faollashtirish'}
                        >
                          {u.isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                        </button>
                        <button
                          onClick={() => { if (confirm("O'chirish?")) deleteUser.mutate(u.id); }}
                          className="p-1.5 text-stone-400 hover:text-red-400 hover:bg-stone-800 rounded-lg transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={6} className="text-center py-10 text-stone-500">Foydalanuvchilar yo'q</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {data?.meta && <Pagination meta={data.meta} onPageChange={setPage} />}

      <Modal isOpen={!!roleModal} onClose={() => setRoleModal(null)} title="Rolni o'zgartirish" size="sm">
        <div className="space-y-3">
          {(['USER', 'MODERATOR', 'ADMIN'] as UserRole[]).map((role) => (
            <button
              key={role}
              onClick={() => roleModal && updateRole.mutate({ id: roleModal.id, role })}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${
                roleModal?.currentRole === role
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
                  : 'border-stone-700 hover:border-stone-600 hover:bg-stone-800 text-stone-300'
              }`}
            >
              <Shield size={16} />
              <span className="font-medium">{role}</span>
              {roleModal?.currentRole === role && <span className="ml-auto text-xs">Hozirgi</span>}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
