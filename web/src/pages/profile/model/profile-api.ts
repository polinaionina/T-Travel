import { z } from 'zod';

import { fetchWithSession } from '../../../shared/auth/auth-api';
import type { PersonalDetails, ProfileDetails } from './profile-store';

const profileSchema = z.object({
    id: z.number().int().positive(),
    email: z.string(),
    contactEmail: z.string().nullish(),
    name: z.string(),
    givenName: z.string().nullish(),
    surname: z.string().nullish(),
    birthDate: z.iso.date().nullish(),
    gender: z.enum(['female', 'male']).nullish(),
    phone: z.string().nullish(),
});

const issue = z.object({
    field: z.string().optional(),
    message: z.string().optional(),
    defaultMessage: z.string().optional(),
});
const errorSchema = issue.extend({
    detail: z.string().optional(),
    errors: z.array(issue).optional(),
});

export class ProfileError extends Error {
    readonly field?: string;

    constructor(message: string, field?: string) {
        super(message);
        this.field = field;
    }
}

type ProfilePatch = Partial<Pick<PersonalDetails, 'givenName' | 'surname'>> & {
    birthDate?: string;
    gender?: PersonalDetails['gender'];
    contactEmail?: string;
    phone?: string;
};

async function requestProfile(userId: string, init: RequestInit): Promise<ProfileDetails> {
    const response = await fetchWithSession('/auth/profile', init);
    if (!response.ok) {
        const { data } = errorSchema.safeParse(await response.json().catch(() => undefined));
        const fieldError = data?.errors?.[0];
        const fallback =
            init.method === 'PATCH'
                ? 'Не удалось сохранить профиль'
                : 'Не удалось загрузить профиль';
        throw new ProfileError(
            fieldError?.defaultMessage ||
                fieldError?.message ||
                data?.message ||
                data?.detail ||
                fallback,
            fieldError?.field ?? data?.field,
        );
    }

    const user = profileSchema.parse(await response.json());
    if (String(user.id) !== userId)
        throw new ProfileError('Сервер вернул профиль другого пользователя');
    const personal = {
        givenName: user.givenName ?? '',
        surname: user.surname ?? '',
        birthDate: user.birthDate ?? '',
        gender: user.gender ?? undefined,
    };

    return {
        name:
            [personal.givenName, personal.surname].filter(Boolean).join(' ') ||
            user.name ||
            user.email,
        email: user.contactEmail ?? user.email,
        phone: user.phone ?? '',
        personal,
    };
}

export function readProfile(userId: string, signal: AbortSignal): Promise<ProfileDetails> {
    return requestProfile(userId, { headers: { Accept: 'application/json' }, signal });
}

export function patchProfile(
    userId: string,
    changes: ProfilePatch,
    signal: AbortSignal,
): Promise<ProfileDetails> {
    return requestProfile(userId, {
        method: 'PATCH',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
        signal,
    });
}
