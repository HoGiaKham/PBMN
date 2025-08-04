import { useEffect, useRef } from 'react';
import { useAuthStore } from '../features/auth/stores/useAuthStore';
import { getProfile } from '@/features/auth/services/authService';

export const useInitAuth = () => {
  const { currentUser, setCurrentUser } = useAuthStore();
  const isFetched = useRef(false);

  useEffect(() => {
    if (isFetched.current || currentUser) return;

    const fetchCurrentUser = async () => {
      try {
        const res = await getProfile();
        if (res.id) {
          setCurrentUser(res);
        } else {
          setCurrentUser(null);
        }
      } catch (err) {
        console.error('Error fetching auth user:', err);
        setCurrentUser(null);
      } finally {
        isFetched.current = true;
      }
    };

    fetchCurrentUser();
  }, [currentUser, setCurrentUser]);
};
