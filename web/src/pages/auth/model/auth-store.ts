import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
    userId: string | undefined;
    signIn: (userId: string) => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            userId: undefined,
            signIn: (userId): void => {
                set({ userId });
            },
        }),
        {
            name: 't-travel:demo-user-id',
            partialize: ({ userId }) => ({ userId }),
            // Keep the existing raw ID so sessions created before Zustand still load.
            storage: {
                getItem(name) {
                    const userId = sessionStorage.getItem(name);
                    return userId === null ? null : { state: { userId } };
                },
                setItem(name, { state }): void {
                    if (state.userId !== undefined) sessionStorage.setItem(name, state.userId);
                },
                removeItem(name): void {
                    sessionStorage.removeItem(name);
                },
            },
        },
    ),
);
