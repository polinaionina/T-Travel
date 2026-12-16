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

export interface PersonalDetails {
    givenName: string;
    surname: string;
    birthDate: string;
    gender?: 'female' | 'male';
}

export interface ProfileContacts {
    email?: string;
    phone?: string;
    marketing?: boolean;
}

const useProfileStore = create<ProfileState>()(
    persist(
        (set) => ({
            names: {},
            personal: {},
            setPersonal: (key, details): void => {
                set(({ personal }) => ({ personal: { ...personal, [key]: details } }));
            },
            contacts: {},
            setContacts: (key, changes): void => {
                set(({ contacts }) => ({
                    contacts: { ...contacts, [key]: { ...contacts[key], ...changes } },
                }));
            },
        }),
        {
            name: 't-travel:profile',
            partialize: ({ names, personal, contacts }) => ({ names, personal, contacts }),
        },
    ),
);

export function useLocalMarketing(key: string): {
    marketing: boolean;
    setMarketing: (value: boolean) => void;
} {
    const marketing = useProfileStore((state) => state.contacts[key]?.marketing ?? false);
    const setContacts = useProfileStore((state) => state.setContacts);
    return {
        marketing,
        setMarketing: (value) => setContacts(key, { marketing: value }),
    };
}

export interface ProfileDetails {
    name: string;
    email: string;
    phone: string;
    personal: PersonalDetails;
}

export function useDemoProfile(
    userId?: string,
    accountEmail?: string,
    fullName?: string,
): ProfileDetails & {
    marketing: boolean;
    updatePersonal: (details: PersonalDetails) => void;
    updateContacts: (changes: ProfileContacts) => void;
} {
    const key = userId ? `user:${userId}` : 'guest';
    const legacyName = useProfileStore((state) => state.names[key]);
    const personal = useProfileStore((state) => state.personal[key]);
    const setPersonal = useProfileStore((state) => state.setPersonal);
    const contacts = useProfileStore((state) => state.contacts[key]);
    const setContacts = useProfileStore((state) => state.setContacts);
    const savedName = legacyName ?? fullName;
    const [givenName = '', ...surname] = (savedName ?? '').trim().split(/\s+/);
    const name = personal
        ? `${personal.givenName} ${personal.surname}`.trim()
        : (savedName ?? accountEmail ?? defaultName);
    return {
        name,
        email: contacts?.email ?? accountEmail ?? '',
        phone: contacts?.phone ?? '',
        marketing: contacts?.marketing ?? false,
        personal: personal ?? {
            givenName,
            surname: surname.join(' '),
            birthDate: '',
            gender: undefined,
        },
        updatePersonal: (value) => setPersonal(key, value),
        updateContacts: (changes) => setContacts(key, changes),
    };
}
