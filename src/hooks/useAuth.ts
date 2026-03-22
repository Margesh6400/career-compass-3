import { useAuthStore } from '../store/authStore';

export const useAuth = () => {
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const isLoading = useAuthStore((state) => state.loading);
  const isAuthenticated = !!user;

  return { user, profile, isLoading, isAuthenticated };
};
