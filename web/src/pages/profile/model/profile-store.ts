import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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
    gender: 'female' | 'male';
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

export function useProfile(userId?: string, accountEmail?: string, fullName?: string) {
    const key = userId ? `user:${userId}` : 'guest';
    const legacyName = useProfileStore((state) => state.names[key] ?? fullName);
    const personal = useProfileStore((state) => state.personal[key]);
    const setPersonal = useProfileStore((state) => state.setPersonal);
    const contacts = useProfileStore((state) => state.contacts[key]);
    const setContacts = useProfileStore((state) => state.setContacts);
    const [givenName = '', ...surname] = (legacyName ?? '').trim().split(/\s+/);
    const name = personal
        ? `${personal.givenName} ${personal.surname}`
        : (legacyName ?? accountEmail ?? defaultName);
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
            givenName,
            surname: surname.join(' '),
            birthDate: '',
            gender: undefined,
        },
        updatePersonal: (value: PersonalDetails) => setPersonal(key, value),
        updateContacts: (changes: ProfileContacts) => setContacts(key, changes),
    };
}
