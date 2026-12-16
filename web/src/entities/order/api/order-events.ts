import { useAuthStore } from '../../../shared/auth/auth-store';

export type OrderEventCallback = () => void;

export function subscribeOrderEvents(
    orderId: number,
    onEvent: OrderEventCallback,
): () => void {
    const { session } = useAuthStore.getState();
    const token = session?.tokens?.accessToken;
    if (!token) return () => {};

    const url = `/orders/${orderId}/stream`;
    const controller = new AbortController();
    const { signal } = controller;

    async function connect(): Promise<void> {
        try {
            const response = await fetch(url, {
                headers: { Accept: 'text/event-stream', Authorization: `Bearer ${token}` },
                signal,
            });
            if (!response.ok || !response.body) {
                onEvent();
                return;
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            while (!signal.aborted) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() ?? '';

                let eventName = '';
                for (const line of lines) {
                    if (line.startsWith('event:')) {
                        eventName = line.slice(6).trim();
                    } else if (line.startsWith('data:')) {
                        if (eventName === 'order-event') onEvent();
                    } else if (line.trim() === '') {
                        eventName = '';
                    }
                }
            }
        } catch {
            // A failed connection is fine as long as polling remains active.
        }
    }

    void connect();
    return () => controller.abort();
}
