import { useId, useState } from 'react';
import type { FormEvent, ReactElement, ReactNode } from 'react';

import editIcon from '../../../shared/assets/edit.svg';
import { todayIso } from '../../../shared/lib/iso-date';
import { Button } from '../../../shared/ui/button';
import { OptionSelect } from '../../../shared/ui/option-select/OptionSelect';
import { TextField } from '../../../shared/ui/text-field';
import { MaskedDateField } from '../../../shared/ui/text-field/MaskedDateField';
import { PhoneInput } from '../../../shared/ui/text-field/PhoneInput';
import { useProfile } from '../model/profile-store';
import styles from './ProfilePage.module.css';

const labels = {
    email: 'Электронная почта',
    phone: 'Номер телефона',
};
const genders = ['Мужской', 'Женский'] as const;
type Field = keyof typeof labels;

function ContactRow({
    field,
    value,
    icon,
    onClick,
}: {
    field: Field;
    value: string;
    icon?: ReactNode;
    onClick: () => void;
}): ReactElement {
    return (
        <button type="button" className={styles.contactRow} onClick={onClick}>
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

export function ProfilePage({
    userId,
    email,
    fullName,
}: {
    userId?: string;
    email?: string;
    fullName?: string;
}): ReactElement {
    const profile = useProfile(userId, email, fullName);
    const [editing, setEditing] = useState<Field>();
    const [gender, setGender] = useState(profile.personal.gender);
    const [genderMissing, setGenderMissing] = useState(false);
    const genderId = useId();
    const phoneId = useId();

    function saveContact(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        if (!editing) return;
        const value = String(new FormData(event.currentTarget).get(editing) ?? '').trim();

        profile.updateContacts({ [editing]: value });
        close();
    }

    function close(): void {
        setEditing(undefined);
    }

    function savePersonal(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const givenName = String(fields.get('givenName') ?? '').trim();
        const surname = String(fields.get('surname') ?? '').trim();
        const birthDate = String(fields.get('birthDate') ?? '');
        if (!gender) {
            setGenderMissing(true);
            document.getElementById(genderId)?.focus();
            return;
        }
        if (!givenName || !surname || !birthDate) return;

        profile.updatePersonal({ givenName, surname, birthDate, gender });
    }

    function row(field: Field, icon?: ReactNode): ReactElement {
        if (editing !== field) {
            return (
                <ContactRow
                    field={field}
                    value={profile[field]}
                    icon={icon}
                    onClick={() => setEditing(field)}
                />
            );
        }

        return (
            <form key={field} className={styles.form} onSubmit={saveContact}>
                {field === 'phone' ? (
                    <div className={styles.phoneField}>
                        <label htmlFor={phoneId}>{labels.phone}</label>
                        <PhoneInput
                            id={phoneId}
                            name={field}
                            defaultValue={profile.phone}
                            autoFocus
                        />
                    </div>
                ) : (
                    <TextField
                        label={labels[field]}
                        name={field}
                        type="email"
                        autoComplete={field}
                        defaultValue={profile[field]}
                        autoFocus
                        required
                    />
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
        <section className={styles.page}>
            <h1>Настройки профиля</h1>
            <section className={styles.card} aria-labelledby="profile-personal">
                <h2 id="profile-personal">Личные данные</h2>
                <form className={styles.personalForm} onSubmit={savePersonal}>
                    <label className={styles.personalField}>
                        <span>Имя</span>
                        <input
                            name="givenName"
                            autoComplete="given-name"
                            defaultValue={profile.personal.givenName}
                            pattern={String.raw`.*\S.*`}
                            maxLength={60}
                            required
                        />
                    </label>
                    <label className={styles.personalField}>
                        <span>Фамилия</span>
                        <input
                            name="surname"
                            autoComplete="family-name"
                            defaultValue={profile.personal.surname}
                            pattern={String.raw`.*\S.*`}
                            maxLength={60}
                            required
                        />
                    </label>
                    <div className={styles.personalRow}>
                        <MaskedDateField
                            className={styles.personalField}
                            label="Дата рождения"
                            name="birthDate"
                            initial={profile.personal.birthDate}
                            max={todayIso()}
                            required
                        />
                        <div>
                            <OptionSelect
                                label="Пол"
                                value={gender ? genders[gender === 'female' ? 1 : 0] : ''}
                                options={genders}
                                triggerId={genderId}
                                appearance="field"
                                invalid={genderMissing}
                                onChange={(option) => {
                                    setGender(option === genders[1] ? 'female' : 'male');
                                    setGenderMissing(false);
                                }}
                            />
                            {genderMissing && (
                                <p className={styles.fieldError} role="alert">
                                    Выберите пол
                                </p>
                            )}
                        </div>
                    </div>
                    <Button type="submit">Сохранить</Button>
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
                <label className={styles.preference}>
                    <input
                        type="checkbox"
                        role="switch"
                        checked={profile.marketing}
                        onChange={(event) =>
                            profile.updateContacts({ marketing: event.currentTarget.checked })
                        }
                    />
                    <span>Я хочу получать предложения об акциях и скидках</span>
                </label>
            </section>
        </section>
    );
}
