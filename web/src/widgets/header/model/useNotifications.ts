import { useEffect, useRef, useState } from 'react';

import { markNotificationRead, readNotifications } from './notifications';
import type { Notification } from './notifications';

export interface NotificationPanelState {
    notifications?: Notification[];
    unreadCount: number;
    loadFailed: boolean;
    markFailed: boolean;
    marking: boolean;
    refresh: () => void;
    markAllRead: () => Promise<void>;
}

export function useNotifications(signedIn: boolean): NotificationPanelState {
    const [notifications, setNotifications] = useState<Notification[]>();
    const [loadFailed, setLoadFailed] = useState(false);
    const [markFailed, setMarkFailed] = useState(false);
    const [marking, setMarking] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const markRequest = useRef<AbortController | null>(null);

    useEffect(() => {
        if (!signedIn || marking) return;
        const controller = new AbortController();
        const { signal } = controller;
        let timer: ReturnType<typeof setTimeout>;

        async function load(): Promise<void> {
            try {
                const list = await readNotifications(signal);
                if (!signal.aborted) {
                    setNotifications(list);
                    setLoadFailed(false);
                }
            } catch {
                if (!signal.aborted) setLoadFailed(true);
            } finally {
                if (!signal.aborted) timer = setTimeout(() => void load(), 30_000);
            }
        }

        void load();
        return (): void => {
            controller.abort();
            clearTimeout(timer);
        };
    }, [signedIn, attempt, marking]);

    useEffect(() => {
        return (): void => markRequest.current?.abort();
    }, []);

    const unread = notifications?.filter((item) => item.status === 'UNREAD') ?? [];

    function refresh(): void {
        setLoadFailed(false);
        setAttempt((value) => value + 1);
    }

    async function markAllRead(): Promise<void> {
        if (markRequest.current || unread.length === 0) return;
        const controller = new AbortController();
        markRequest.current = controller;
        setMarking(true);
        setMarkFailed(false);
        try {
            const results = await Promise.allSettled(
                unread.map(({ id }) => markNotificationRead(id, controller.signal)),
            );
            if (controller.signal.aborted) return;

            const readIds = new Set(
                unread
                    .filter((_, index) => results[index].status === 'fulfilled')
                    .map(({ id }) => id),
            );
            setNotifications((list) =>
                list?.map((item) => (readIds.has(item.id) ? { ...item, status: 'READ' } : item)),
            );
            setMarkFailed(readIds.size !== unread.length);
        } finally {
            markRequest.current = null;
            if (!controller.signal.aborted) setMarking(false);
        }
    }

    return {
        notifications,
        unreadCount: unread.length,
        loadFailed,
        markFailed,
        marking,
        refresh,
        markAllRead,
    };
}
