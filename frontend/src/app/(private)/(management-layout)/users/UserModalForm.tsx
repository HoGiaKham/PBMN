import { useEffect, useState } from 'react';
import { createUser, updateUser } from '@/features/user/services/userService';
import { User } from '@/features/user/types';
import Button from '@/components/ui/Button';
import { Role } from '@/features/role/types';
import { getRoles } from '@/features/role/services/roleService';

type UserModalFormProps = {
  user?: User;
  onClose: () => void;
  onSuccess: () => void;
};

export default function UserModalForm({ user, onClose, onSuccess }: UserModalFormProps) {
  const [username, setUsername] = useState(user?.username || '');
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [isActive, setIsActive] = useState(user?.isActive ?? true);

  const [allRoles, setAllRoles] = useState<Role[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<number[]>(user?.roles?.map(r => r.id) || []);

  useEffect(() => {
    const fetchRoles = async () => {
      const roles = await getRoles();
      setAllRoles(roles);
    };
    fetchRoles();
  }, []);

  const handleToggleRole = (roleId: number) => {
    setSelectedRoles((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user && password !== repeatPassword) {
      alert('Mật khẩu không khớp');
      return;
    }

    try {
      if (user) {
        await updateUser(user.id, {
          fullName,
          isActive,
          roleIds: selectedRoles,
          ...(password && { password, repeatPassword }),
        });
      } else {
        await createUser({
          username,
          fullName,
          password,
          repeatPassword,
          isActive,
          roleIds: selectedRoles,
        });
      }

      onSuccess();
      onClose();
    } catch (error) {
      console.error('User save failed:', error);
      alert('Có lỗi xảy ra khi lưu người dùng');
    }
  };

  return (
    <div className="min-w-[900px] bg-white p-6 rounded-md shadow-md w-full">
      <h2 className="text-xl font-semibold mb-4">
        {user ? 'Cập nhật người dùng' : 'Thêm người dùng mới'}
      </h2>
      <form onSubmit={handleSubmit}>
        {!user && (
          <label className="block mb-4">
            <span className="block font-medium mb-1">Tên đăng nhập</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full border border-line px-3 py-2 rounded"
              required
            />
          </label>
        )}

        <label className="block mb-4">
          <span className="block font-medium mb-1">Họ tên</span>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full border border-line px-3 py-2 rounded"
          />
        </label>

        <label className="block mb-4">
          <span className="block font-medium mb-1">Mật khẩu</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-line px-3 py-2 rounded"
            placeholder={user ? 'Để trống nếu không đổi' : ''}
            {...(!user && { required: true })}
          />
        </label>

        <label className="block mb-4">
          <span className="block font-medium mb-1">Xác nhận mật khẩu</span>
          <input
            type="password"
            value={repeatPassword}
            onChange={(e) => setRepeatPassword(e.target.value)}
            className="w-full border border-line px-3 py-2 rounded"
            {...(!user && { required: true })}
          />
        </label>

        <label className="flex items-center gap-2 mb-4 max-w-max">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className='w-max'
          />
          <span>Đang hoạt động</span>
        </label>

        <div className="mb-4">
          <span className="block font-medium mb-1">Phân quyền</span>
          <div className="flex flex-wrap gap-2">
            {allRoles.map((role) => (
              <label key={role.id} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={selectedRoles.includes(role.id)}
                  onChange={() => handleToggleRole(role.id)}
                />
                <span>{role.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" className="px-6">
            {user ? 'Lưu thay đổi' : 'Tạo mới'}
          </Button>
        </div>
      </form>
    </div>
  );
}
