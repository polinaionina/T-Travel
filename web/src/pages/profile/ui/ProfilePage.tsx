import { useId, useState } from 'react';
import type { FormEvent, ReactElement, ReactNode } from 'react';

import editIcon from '../../../shared/assets/edit.svg';
import { todayIso } from '../../../shared/lib/iso-date';
import { Button } from '../../../shared/ui/button';
import { LoadingMessage } from '../../../shared/ui/LoadingMessage';
import { OptionSelect } from '../../../shared/ui/option-select/OptionSelect';
import { TextField } from '../../../shared/ui/text-field';
import { MaskedDateField } from '../../../shared/ui/text-field/MaskedDateField';
import { PhoneInput } from '../../../shared/ui/text-field/PhoneInput';
import { ProfileError } from '../model/profile-api';
import type { Profile } from '../model/useProfile';
import styles from './ProfilePage.module.css';

const labels = {
    email: 'Электронная почта',
    phone: 'Номер телефона',
};
const genders = {
    'Не указан': undefined,
    Мужской: 'male',
    Женский: 'female',
} as const;
type Field = keyof typeof labels;
interface SaveIssue {
    message: string;
    field?: string;
}

function saveIssue(error: unknown): SaveIssue {
    return error instanceof ProfileError
        ? { message: error.message, field: error.field }
        : { message: 'Не удалось сохранить данные. Попробуйте ещё раз' };
}

function ContactRow({
    field,
    value,
    icon,
    onClick,
    disabled,
}: {
    field: Field;
    value: string;
    icon?: ReactNode;
    onClick: () => void;
    disabled: boolean;
}): ReactElement {
    return (
        <button type="button" className={styles.contactRow} onClick={onClick} disabled={disabled}>
            {icon}
            <span className={styles.value}>
                <span>{labels[field]}</span>
                <span className={field === 'phone' ? styles.phoneValue : undefined}>
                    {value || (field === 'email' ? 'Не указана' : 'Не указан')}
                </span>
            </span>
            <img className={styles.editIcon} src={editIcon} alt="" width={18} height={18} />
        </button>
    );
}

export function ProfilePage({ profile }: { profile: Profile }): ReactElement {
    return (
        <section className={styles.page}>
            <h1>Настройки профиля</h1>
            {profile.status === 'loading' && <LoadingMessage>Загружаем профиль…</LoadingMessage>}
            {profile.status === 'error' && (
                <div>
                    <p role="alert">Не удалось загрузить профиль</p>
                    <Button variant="secondary" onClick={profile.retry}>
                        Повторить
                    </Button>
                </div>
            )}
            {profile.status === 'ready' && <ProfileForm profile={profile} />}
        </section>
    );
}

function ProfileForm({ profile }: { profile: Profile }): ReactElement {
    const [editing, setEditing] = useState<Field>();
    const [gender, setGender] = useState(profile.personal.gender);
    const [personalVersion, setPersonalVersion] = useState(0);
    const [personalError, setPersonalError] = useState<SaveIssue>();
    const [contactError, setContactError] = useState<SaveIssue>();
    const [personalSaved, setPersonalSaved] = useState(false);
    const [contactSaved, setContactSaved] = useState(false);
    const phoneId = useId();
    const personalId = useId();

    async function saveContact(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        if (!editing || profile.saving) return;
        const value = String(new FormData(event.currentTarget).get(editing) ?? '').trim();
        setContactError(undefined);
        setContactSaved(false);
        try {
            await profile.saveContact(editing, value);
            close();
            setContactSaved(true);
        } catch (error) {
            setContactError(saveIssue(error));
        }
    }

    function close(): void {
        setEditing(undefined);
        setContactError(undefined);
    }

    async function savePersonal(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        if (profile.saving) return;
        const fields = new FormData(event.currentTarget);
        const givenName = String(fields.get('givenName') ?? '').trim();
        const surname = String(fields.get('surname') ?? '').trim();
        const birthDate = String(fields.get('birthDate') ?? '');
        setPersonalError(undefined);
        setPersonalSaved(false);
        if (birthDate && birthDate >= todayIso()) {
            setPersonalError({
                message: 'Дата рождения должна быть в прошлом',
                field: 'birthDate',
            });
            return;
        }
        try {
            const saved = await profile.savePersonal({ givenName, surname, birthDate, gender });
            setGender(saved.gender);
            setPersonalVersion((version) => version + 1);
            setPersonalSaved(true);
        } catch (error) {
            setPersonalError(saveIssue(error));
        }
    }

    function personalFieldError(field: string): ReactElement | undefined {
        if (personalError?.field !== field) return;
        return (
            <span className={styles.saveError} id={`${personalId}-${field}`} role="alert">
                {personalError.message}
            </span>
        );
    }

    function row(field: Field, icon?: ReactNode): ReactElement {
        if (editing !== field) {
            return (
                <ContactRow
                    field={field}
                    value={profile[field]}
                    icon={icon}
                    disabled={profile.saving}
                    onClick={() => {
                        setContactSaved(false);
                        setEditing(field);
                    }}
                />
            );
        }

        return (
            <form
                key={field}
                className={styles.form}
                onSubmit={(event) => void saveContact(event)}
                inert={profile.saving}
            >
                {field === 'phone' ? (
                    <div className={styles.phoneField}>
                        <label htmlFor={phoneId}>{labels.phone}</label>
                        <PhoneInput
                            id={phoneId}
                            name={field}
                            defaultValue={profile.phone}
                            autoFocus
                        />
                        {contactError?.field === 'phone' && (
                            <span className={styles.saveError} role="alert">
                                {contactError.message}
                            </span>
                        )}
                    </div>
                ) : (
                    <TextField
                        label={labels[field]}
                        name={field}
                        type="email"
                        autoComplete={field}
                        defaultValue={profile[field]}
                        error={
                            contactError?.field === 'contactEmail'
                                ? contactError.message
                                : undefined
                        }
                        maxLength={255}
                        autoFocus
                        required
                    />
                )}
                {contactError &&
                    contactError.field !== (field === 'email' ? 'contactEmail' : 'phone') && (
                        <p className={styles.saveError} role="alert">
                            {contactError.message}
                        </p>
                    )}
                <div className={styles.actions}>
                    <Button type="submit" size="compact">
                        Сохранить
                    </Button>
                    <button className={styles.cancel} type="button" onClick={close}>
                        Отмена
                    </button>
                </div>
            </form>
        );
    }

    return (
        <>
            {profile.saving && <p role="status">Сохраняем профиль…</p>}
            <section className={styles.card} aria-labelledby="profile-personal">
                <h2 id="profile-personal">Личные данные</h2>
                <form
                    key={personalVersion}
                    className={styles.personalForm}
                    onSubmit={(event) => void savePersonal(event)}
                    inert={profile.saving}
                >
                    <label className={styles.personalField}>
                        <span>Имя</span>
                        <input
                            name="givenName"
                            autoComplete="given-name"
                            defaultValue={profile.personal.givenName}
                            pattern={String.raw`.*\S.*`}
                            maxLength={60}
                            aria-invalid={personalError?.field === 'givenName' || undefined}
                            aria-describedby={
                                personalError?.field === 'givenName'
                                    ? `${personalId}-givenName`
                                    : undefined
                            }
                            required
                        />
                        {personalFieldError('givenName')}
                    </label>
                    <label className={styles.personalField}>
                        <span>Фамилия</span>
                        <input
                            name="surname"
                            autoComplete="family-name"
                            defaultValue={profile.personal.surname}
                            pattern={String.raw`.*\S.*`}
                            maxLength={60}
                            aria-invalid={personalError?.field === 'surname' || undefined}
                            aria-describedby={
                                personalError?.field === 'surname'
                                    ? `${personalId}-surname`
                                    : undefined
                            }
                            required
                        />
                        {personalFieldError('surname')}
                    </label>
                    <div className={styles.personalRow}>
                        <MaskedDateField
                            className={styles.personalField}
                            label="Дата рождения"
                            name="birthDate"
                            initial={profile.personal.birthDate}
                            max={todayIso()}
                        />
                        <OptionSelect
                            label="Пол"
                            value={
                                gender === 'female' ? 'Женский' : gender === 'male' ? 'Мужской' : ''
                            }
                            options={Object.keys(genders)}
                            appearance="field"
                            onChange={(option) =>
                                setGender(genders[option as keyof typeof genders])
                            }
                        />
                    </div>
                    {personalFieldError('birthDate')}
                    {personalFieldError('gender')}
                    {personalError &&
                        !['givenName', 'surname', 'birthDate', 'gender'].includes(
                            personalError.field ?? '',
                        ) && (
                            <p className={styles.saveError} role="alert">
                                {personalError.message}
                            </p>
                        )}
                    <Button type="submit">Сохранить</Button>
                    {personalSaved && (
                        <p className={styles.saveStatus} role="status">
                            Личные данные сохранены
                        </p>
                    )}
                </form>
            </section>
            <section className={styles.card} aria-labelledby="profile-contacts">
                <h2 id="profile-contacts">Контактные данные</h2>
                <div className={styles.rows}>
                    {row(
                        'email',
                        <svg
                            className={styles.contactIcon}
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                        >
                            <path d="M2 9a2 2 0 0 1 .86-1.64l8-5.3a2 2 0 0 1 2.28 0l8 5.3A2 2 0 0 1 22 9v9a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9Zm3 .2 7 4.5 7-4.5L12 4.6 5 9.2Z" />
                        </svg>,
                    )}
                    {row(
                        'phone',
                        <svg
                            className={styles.contactIcon}
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                        >
                            <path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.2 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11 11 0 0 0 .6 3.6 1 1 0 0 1-.2 1l-2.3 2.2Z" />
                        </svg>,
                    )}
                </div>
                {contactSaved && (
                    <p className={styles.contactStatus} role="status">
                        Контактные данные сохранены
                    </p>
                )}
                {profile.marketing !== undefined && (
                    <label className={styles.preference}>
                        <input
                            type="checkbox"
                            role="switch"
                            checked={profile.marketing}
                            onChange={(event) => profile.setMarketing(event.currentTarget.checked)}
                        />
                        <span>Я хочу получать предложения об акциях и скидках</span>
                    </label>
                )}
            </section>
        </>
    );
}
