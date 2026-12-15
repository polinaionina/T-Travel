import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { mockAuthEnabled } from '../../../shared/auth/auth-store';

const defaultName = 'Анна К.';

interface ProfileState {
    names: Record<string, string>;
    personal: Record<string, PersonalDetails>;
    setPersonal: (key: string, details: PersonalDetails) => void;
    contacts: Record<string, ProfileContacts>;
    setContacts: (key: string, changes: ProfileContacts) => void;
}

interface PersonalDetails {
    givenName: string;
    surname: string;
    birthDate: string;
    gender?: 'female' | 'male';
}

interface ProfileContacts {
    email?: string;
    phone?: string;
    marketing?: boolean;
}

const useProfileStore = create<ProfileState>()(
    persist(
        (set) => ({
            names: {},
            personal: {},
            setPersonal: (key, details) =>
                set(({ personal }) => ({ personal: { ...personal, [key]: details } })),
            contacts: {},
            setContacts: (key, changes) =>
                set(({ contacts }) => ({
                    contacts: { ...contacts, [key]: { ...contacts[key], ...changes } },
                })),
        }),
        {
            name: 't-travel:profile',
            partialize: ({ names, personal, contacts }) => ({ names, personal, contacts }),
        },
    ),
);

function registrationName(fullName: string): Pick<PersonalDetails, 'givenName' | 'surname'> {
    const [first = '', ...rest] = fullName.trim().split(/\s+/);
    return rest.length
        ? { givenName: rest.join(' '), surname: first }
        : { givenName: first, surname: '' };
}

export function initializeProfileName(userId: string, fullName: string): void {
    const key = `user:${userId}`;
    const state = useProfileStore.getState();
    if (state.personal[key]) return;

    state.setPersonal(key, { ...registrationName(fullName), birthDate: '' });
}

export function useProfile(userId?: string, accountEmail?: string, fullName?: string) {
    const key = userId ? `user:${userId}` : 'guest';
    const legacyName = useProfileStore((state) => state.names[key]);
    const personal = useProfileStore((state) => state.personal[key]);
    const setPersonal = useProfileStore((state) => state.setPersonal);
    const contacts = useProfileStore((state) => state.contacts[key]);
    const setContacts = useProfileStore((state) => state.setContacts);
    const savedName = mockAuthEnabled ? (legacyName ?? fullName) : (fullName ?? legacyName);
    const [givenName = '', ...surname] = (savedName ?? '').trim().split(/\s+/);
    const defaultPersonalName =
        fullName && !mockAuthEnabled
            ? registrationName(fullName)
            : { givenName, surname: surname.join(' ') };
    const name = personal
        ? `${personal.givenName} ${personal.surname}`.trim()
        : (savedName ?? accountEmail ?? defaultName);
    const initials = name
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => Array.from(word)[0])
        .join('')
        .toLocaleUpperCase('ru-RU');

    return {
        name,
        initials,
        email: contacts?.email ?? accountEmail ?? '',
        phone: contacts?.phone ?? '',
        marketing: contacts?.marketing ?? false,
        personal: personal ?? {
            ...defaultPersonalName,
            birthDate: '',
            gender: undefined,
        },
        updatePersonal: (value: PersonalDetails) => setPersonal(key, value),
        updateContacts: (changes: ProfileContacts) => setContacts(key, changes),
    };
}
