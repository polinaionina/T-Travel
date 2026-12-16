import { useEffect, useRef, useState } from 'react';

import { mockAuthEnabled } from '../../../shared/auth/auth-store';
import type { Account } from '../../../shared/auth/auth-store';
import { patchProfile, ProfileError, readProfile } from './profile-api';
import { useDemoProfile } from './profile-store';
import type { PersonalDetails, ProfileDetails } from './profile-store';

export interface Profile extends ProfileDetails {
    initials: string;
    status: 'loading' | 'error' | 'ready';
    saving: boolean;
    retry: () => void;
    savePersonal: (details: PersonalDetails) => Promise<PersonalDetails>;
    saveContact: (field: 'email' | 'phone', value: string) => Promise<void>;
    marketing?: boolean;
    setMarketing: (value: boolean) => void;
}

export function useProfile(account?: Account): Profile {
    const demo = useDemoProfile(
        mockAuthEnabled ? account?.userId : undefined,
        account?.email,
        account?.fullName,
    );
    const [result, setResult] = useState<{
        account: Account;
        attempt: number;
        details?: ProfileDetails;
    }>();
    const [attempt, setAttempt] = useState(0);
    const [savingFor, setSavingFor] = useState<Account>();
    const saveRequest = useRef<AbortController | null>(null);

    useEffect(() => {
        if (mockAuthEnabled || !account) return;
        const controller = new AbortController();
        const { signal } = controller;
        void readProfile(account.userId, signal).then(
            (details) => {
                if (!signal.aborted) setResult({ account, attempt, details });
            },
            () => {
                if (!signal.aborted) setResult({ account, attempt });
            },
        );
        return (): void => controller.abort();
    }, [account, attempt]);

    useEffect(() => {
        return (): void => saveRequest.current?.abort();
    }, [account]);

    const loaded = result?.account === account && result?.attempt === attempt ? result : undefined;
    const details = mockAuthEnabled ? demo : loaded?.details;
    const name = details?.name ?? account?.fullName ?? account?.email ?? '';

    async function save(changes: Parameters<typeof patchProfile>[1]): Promise<ProfileDetails> {
        if (!account || !loaded?.details || saveRequest.current) {
            throw new ProfileError('Дождитесь загрузки профиля или завершения сохранения');
        }

        const controller = new AbortController();
        saveRequest.current = controller;
        setSavingFor(account);
        try {
            const details = await patchProfile(account.userId, changes, controller.signal);
            controller.signal.throwIfAborted();
            setResult({ account, attempt, details });
            return details;
        } finally {
            saveRequest.current = null;
            if (!controller.signal.aborted) setSavingFor(undefined);
        }
    }

    return {
        name,
        initials: name
            .split(/\s+/)
            .slice(0, 2)
            .map((word) => Array.from(word)[0])
            .join('')
            .toLocaleUpperCase('ru-RU'),
        email: details?.email ?? account?.email ?? '',
        phone: details?.phone ?? '',
        personal: details?.personal ?? { givenName: '', surname: '', birthDate: '' },
        status: details ? 'ready' : loaded ? 'error' : 'loading',
        saving: Boolean(account && savingFor === account),
        retry: () => setAttempt((value) => value + 1),
        savePersonal: async (personal): Promise<PersonalDetails> => {
            if (mockAuthEnabled) {
                demo.updatePersonal(personal);
                return personal;
            }

            if (!personal.birthDate && details?.personal.birthDate) {
                throw new ProfileError('Очистка даты рождения пока недоступна', 'birthDate');
            }
            if (!personal.gender && details?.personal.gender) {
                throw new ProfileError('Очистка пола пока недоступна', 'gender');
            }
            const updated = await save({ ...personal, birthDate: personal.birthDate || undefined });
            return updated.personal;
        },
        saveContact: async (field, value): Promise<void> => {
            if (mockAuthEnabled) {
                demo.updateContacts({ [field]: value });
                return;
            }

            const givenName = details?.personal.givenName;
            const surname = details?.personal.surname;
            if (!givenName || !surname) {
                throw new ProfileError('Сначала укажите и сохраните имя и фамилию');
            }
            await save({
                givenName,
                surname,
                ...(field === 'email' ? { contactEmail: value } : { phone: value }),
            });
        },
        marketing: mockAuthEnabled ? demo.marketing : undefined,
        setMarketing: (value) => demo.updateContacts({ marketing: value }),
    };
}
