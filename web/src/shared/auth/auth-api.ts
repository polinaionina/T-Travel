import { z } from 'zod';

import { mockAuthEnabled, useAuthStore } from './auth-store';
import type { Account, Session, SessionTokens } from './auth-store';

const tokensSchema = z.object({
    accessToken: z.string().min(1),
    refreshToken: z.string().min(1),
    tokenType: z.literal('Bearer'),
    expiresIn: z.number().int().positive(),
});

const registrationSchema = z.object({
    user: z.object({ id: z.number().int().positive(), email: z.email(), name: z.string().min(1) }),
    tokens: tokensSchema,
});

const demoLoginSchema = z.object({ userId: z.string().min(1), fullName: z.string().optional() });

const claimsSchema = z.object({
    sub: z.string().regex(/^[1-9]\d*$/),
    exp: z.number().int().positive(),
});

export class AuthError extends Error {
    readonly status: number;

    constructor(status: number) {
        super(`Auth request failed with HTTP ${status}`);
        this.status = status;
    }
}

async function postAuth(action: string, body: object): Promise<Response> {
    const response = await fetch(`/auth/${action}`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });

    if (!response.ok) throw new AuthError(response.status);
    return response;
}

function readTokens(value: unknown): { userId: string; tokens: SessionTokens } {
    const { accessToken, refreshToken, expiresIn } = tokensSchema.parse(value);
    const [, payload] = accessToken.split('.');
    const claims = claimsSchema.parse(
        JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))),
    );

    return {
        userId: claims.sub,
        tokens: {
            accessToken,
            refreshToken,
            expiresAt: Math.min(claims.exp * 1000, Date.now() + expiresIn * 1000),
        },
    };
}

interface Credentials {
    email: string;
    password: string;
}

export async function login(credentials: Credentials): Promise<void> {
    const response = await postAuth('login', credentials);
    const data: unknown = await response.json();

    if (mockAuthEnabled) {
        const { userId, fullName } = demoLoginSchema.parse(data);
        useAuthStore
            .getState()
            .setSession({ account: { userId, fullName, email: credentials.email } });
        return;
    }

    const { userId, tokens } = readTokens(data);
    useAuthStore.getState().setSession({ account: { userId, email: credentials.email }, tokens });
}

export async function register(
    credentials: Credentials & { name: string },
): Promise<Account & { fullName: string }> {
    const response = await postAuth('register', credentials);
    const { user, tokens: data } = registrationSchema.parse(await response.json());
    const { userId, tokens } = readTokens(data);
    if (String(user.id) !== userId) throw new Error('Registration returned a different account');

    const account = { userId, email: user.email, fullName: user.name };
    useAuthStore.getState().setSession({ account, tokens });
    return account;
}

const pendingRefresh = new Map<Account, Promise<SessionTokens>>();

function refreshSession(session: Session & { tokens: SessionTokens }): Promise<SessionTokens> {
    const { account, tokens } = session;
    const pending = pendingRefresh.get(account);
    if (pending) return pending;

    const refresh = (async (): Promise<SessionTokens> => {
        try {
            const response = await postAuth('refresh', { refreshToken: tokens.refreshToken });
            const updated = readTokens(await response.json());
            if (updated.userId !== account.userId)
                throw new Error('Refresh returned a different account');

            const state = useAuthStore.getState();
            if (state.session?.account === account)
                state.setSession({ account, tokens: updated.tokens });
            return updated.tokens;
        } catch (error) {
            const state = useAuthStore.getState();
            if (
                state.session?.account === account &&
                error instanceof AuthError &&
                [400, 401, 403].includes(error.status)
            ) {
                state.setSession();
            }
            throw error;
        } finally {
            pendingRefresh.delete(account);
        }
    })();

    pendingRefresh.set(account, refresh);
    return refresh;
}

export async function logout(): Promise<void> {
    const { session, setSession } = useAuthStore.getState();
    setSession();
    if (!session?.tokens) return;

    const rotated = await pendingRefresh.get(session.account)?.catch(() => undefined);
    await postAuth('logout', { refreshToken: (rotated ?? session.tokens).refreshToken });
}

export { fetchWithSession as fetchOrchestrator };

export async function fetchWithSession(path: string, init: RequestInit): Promise<Response> {
    init.signal?.throwIfAborted();
    const { session } = useAuthStore.getState();
    if (!session?.tokens) {
        if (mockAuthEnabled) return fetch(path, init);
        throw new AuthError(401);
    }

    const { account } = session;
    const send = (tokens: SessionTokens): Promise<Response> => {
        init.signal?.throwIfAborted();
        if (useAuthStore.getState().session?.account !== account) throw new AuthError(401);
        const headers = new Headers(init.headers);
        headers.set('Authorization', `Bearer ${tokens.accessToken}`);
        return fetch(path, { ...init, headers });
    };

    let tokens = session.tokens;
    if (Date.now() >= tokens.expiresAt - 5000) tokens = await refreshSession({ account, tokens });

    const response = await send(tokens);
    // The orchestrator can reject an unauthenticated request with 403.
    if (response.status !== 401 && response.status !== 403) return response;

    init.signal?.throwIfAborted();
    const current = useAuthStore.getState().session;
    if (current?.account !== account || !current.tokens) return response;

    const renewed =
        current.tokens === tokens ? await refreshSession({ account, tokens }) : current.tokens;
    return send(renewed);
}
