import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      school: null,

      setAuth: (user, token) => {
        set({ user, token, school: user?.school || null });
        localStorage.setItem('schoolos_token', token);
      },

      updateUser: (user) =>
        set((state) => ({
          user,
          school: user?.school || state.school,
        })),

      updateSchool: (school) => set({ school }),

      logout: () => {
        set({ user: null, token: null, school: null });
        localStorage.removeItem('schoolos_token');
        localStorage.removeItem('schoolos_user');
      },

      isAuthenticated: () => !!get().token,

      isAdmin: () => get().user?.role === 'admin',
      isTeacher: () => get().user?.role === 'teacher',
      isStudent: () => get().user?.role === 'student',
    }),
    {
      name: 'schoolos_user',
      partialize: (state) => ({ user: state.user, token: state.token, school: state.school }),
    }
  )
);

export default useAuthStore;
