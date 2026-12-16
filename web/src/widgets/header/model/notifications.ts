import { z } from 'zod';

import { fetchOrchestrator } from '../../../shared/auth/auth-api';

const notificationSchema = z.object({
    id: z.number().int().positive(),
    orderId: z.number().int().positive().nullish(),
    message: z.string(),
    status: z.enum(['UNREAD', 'READ']),
    createdAt: z.iso.datetime({ offset: true }),
});

export type Notification = z.infer<typeof notificationSchema>;

export async function readNotifications(signal: AbortSignal): Promise<Notification[]> {
    const response = await fetchOrchestrator('/notifications', { signal });
    if (!response.ok) throw new Error('Не удалось загрузить уведомления.');
    return z.array(notificationSchema).parse(await response.json());
}

export async function markNotificationRead(id: number, signal: AbortSignal): Promise<void> {
    const response = await fetchOrchestrator(`/notifications/${id}/read`, {
        method: 'POST',
        signal,
    });
    if (!response.ok) throw new Error('Не удалось отметить уведомление прочитанным.');
}
