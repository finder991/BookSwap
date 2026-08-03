import { useSessionStore } from './sessionStore';

export const useCurrentUser = () => useSessionStore((state) => state.user);
export const useAuthStatus = () => useSessionStore((state) => state.status);
export const useIsAdmin = () => useSessionStore((state) => state.user?.role === 'ADMIN');
