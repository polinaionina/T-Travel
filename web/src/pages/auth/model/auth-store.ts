import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
    userId: string | undefined;
    email?: string;
    fullName?: string;
    signIn: (userId: string, email: string, fullName?: string) => void;
    signOut: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            userId: undefined,
            signIn: (userId, email, fullName): void => {
                set({ userId, email, fullName });
            },
            signOut: () => set({ userId: undefined, email: undefined, fullName: undefined }),
        }),
        {
            name: 't-travel:demo-user-id',
            partialize: ({ userId, email, fullName }) => ({ userId, email, fullName }),
            storage: {
                getItem(name) {
                    const value = sessionStorage.getItem(name);
                    if (value === null) return null;
                    // Older sessions stored only the raw user ID.
                    if (!value.startsWith('{'))
                        return { state: { userId: value, email: undefined, fullName: undefined } };

                    try {
                        const state: unknown = JSON.parse(value);
                        if (
                            !state ||
                            typeof state !== 'object' ||
                            !('userId' in state) ||
                            typeof state.userId !== 'string'
                        ) {
                            return null;
                        }
                        const email =
                            'email' in state && typeof state.email === 'string'
                                ? state.email
                                : undefined;
                        const fullName =
                            'fullName' in state && typeof state.fullName === 'string'
                                ? state.fullName
                                : undefined;
                        return { state: { userId: state.userId, email, fullName } };
                    } catch {
                        return null;
                    }
                },
                setItem(name, { state }): void {
                    if (state.userId === undefined) sessionStorage.removeItem(name);
                    else sessionStorage.setItem(name, JSON.stringify(state));
                },
                removeItem(name): void {
                    sessionStorage.removeItem(name);
                },
            },
        },
    ),
);
