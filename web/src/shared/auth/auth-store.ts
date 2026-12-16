import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const mockAuthEnabled = import.meta.env.DEV && import.meta.env.VITE_ENABLE_MSW === 'true';

export interface Account {
    userId: string;
    email: string;
    fullName?: string;
}

export interface SessionTokens {
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
}

export interface Session {
    account: Account;
    tokens?: SessionTokens;
}

interface AuthState {
    session?: Session;
    setSession: (session?: Session) => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            session: undefined,
            setSession: (session): void => {
                set({ session });
            },
        }),
        {
            name: mockAuthEnabled ? 't-travel:demo-session' : 't-travel:auth-session',
            storage: createJSONStorage(() => sessionStorage),
            partialize: ({ session }) => ({ session }),
        },
    ),
);
