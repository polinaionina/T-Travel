import { useEffect, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { IMask, IMaskInput } from 'react-imask';
import { useLocation } from 'react-router';

import { internationalPassport } from '../../../entities/passenger';
import type { Passenger, PassengerDraft } from '../../../entities/passenger';
import { OptionSelect } from '../../../shared/ui/option-select/OptionSelect';
import { MaskedDateField } from '../../../shared/ui/text-field/MaskedDateField';
import { PhoneInput } from '../../../shared/ui/text-field/PhoneInput';
import alertTriangle from '../assets/alert-triangle.svg';
import {
    birthCertificate,
    birthCertificateExample,
    citizenships,
    documentTypes,
    genders,
    passport,
    passengerDetailsSchema,
} from '../model/passenger-details-schema';
import styles from './PassengerDetails.module.css';

const documentLabels = {
    [passport]: 'паспорта',
    [internationalPassport]: 'загранпаспорта',
    [birthCertificate]: 'свидетельства',
};
type DocumentType = (typeof documentTypes)[number];
const documentMasks = {
    [passport]: '0000 000000',
    [internationalPassport]: '00 0000000',
    [birthCertificate]: 'R[R][R][R]-LL 000000',
};
const documentDefinitions = {
    R: IMask.createMask({
        mask: /^[IVX]?$/,
        prepareChar: (value) => value.replaceAll('І', 'I').replaceAll('Х', 'X'),
    }),
    L: /[А-ЯЁ]/,
};

const serverFieldToFormName: Record<string, string> = {
    firstName: 'givenName',
    lastName: 'surname',
    middleName: 'patronymic',
    birthDate: 'birthDate',
    gender: 'gender',
    citizenship: 'citizenship',
    documentType: 'documentType',
    documentNumber: 'documentNumber',
    documentExpiry: 'documentExpiry',
    email: 'email',
    phone: 'phone',
};

interface FieldError {
    field?: string;
    message?: string;
}

function serverErrorField(field?: string): string | undefined {
    if (!field) return undefined;
    const passengerMatch = field.match(/^passengers\[(\d+)\]\.(\w+)$/);
    if (passengerMatch) {
        const name = serverFieldToFormName[passengerMatch[2]];
        return name ? `${name}-${Number(passengerMatch[1]) + 1}` : undefined;
    }
    const contactMatch = field.match(/^contacts\.(\w+)$/);
    return contactMatch ? serverFieldToFormName[contactMatch[1]] : undefined;
}

function fieldProps(
    name: string,
    message?: string,
): { name: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string } {
    return {
        name,
        'aria-invalid': message ? true : undefined,
        'aria-describedby': message ? `${name}-error` : undefined,
    };
}

function FieldErrorMessage({
    name,
    message,
}: {
    name: string;
    message?: string;
}): ReactElement | null {
    if (!message) return null;
    return (
        <p id={`${name}-error`} className={styles.fieldError} role="alert">
            {message}
        </p>
    );
}

function PassengerSelect({
    name,
    label,
    value,
    options,
    onChange,
    message,
}: {
    name: string;
    label: string;
    value: string;
    options: readonly string[];
    onChange: (value: string) => void;
    message?: string;
}): ReactElement {
    return (
        <div className={styles.field}>
            <input type="hidden" name={name} value={value} />
            <OptionSelect
                label={label}
                value={value}
                options={options}
                onChange={onChange}
                triggerId={name}
                appearance="field"
                invalid={Boolean(message)}
                describedBy={message ? `${name}-error` : undefined}
            />
            <FieldErrorMessage name={name} message={message} />
        </div>
    );
}

function Consent({
    accepted = false,
    name,
    message,
}: {
    accepted?: boolean;
    name: string;
    message?: string;
}): ReactElement {
    return (
        <div className={styles.consentField}>
            <label className={styles.consent}>
                <input
                    type="checkbox"
                    defaultChecked={accepted}
                    required
                    {...fieldProps(name, message)}
                />
                <span>
                    Я даю согласие на{' '}
                    <span className={styles.consentSubject}>обработку персональных данных</span>
                </span>
            </label>
            <FieldErrorMessage name={name} message={message} />
        </div>
    );
}

function PassengerFields({
    number,
    initial,
    international,
    errorFor,
    clearError,
}: {
    number: number;
    initial?: Passenger;
    international: boolean;
    errorFor: (name: string) => string | undefined;
    clearError: (name: string) => void;
}): ReactElement {
    const [noPatronymic, setNoPatronymic] = useState(Boolean(initial && !initial.patronymic));
    const [gender, setGender] = useState(
        initial ? (initial.gender === 'female' ? genders[1] : genders[0]) : '',
    );
    const savedType = documentTypes.find((type) => type === initial?.documentType);
    const [selectedType, setSelectedType] = useState<DocumentType | undefined>(savedType);
    const type = selectedType ?? (international ? internationalPassport : passport);
    const [numbers, setNumbers] = useState<Partial<Record<DocumentType, string>>>(() =>
        initial ? { [type]: initial.documentNumber } : {},
    );
    const numberLabel = `Серия и № ${documentLabels[type]}`;
    const fieldName = (name: string): string => `${name}-${number}`;
    const field = (name: string): ReturnType<typeof fieldProps> =>
        fieldProps(fieldName(name), errorFor(fieldName(name)));
    const message = (name: string): string | undefined => errorFor(fieldName(name));

    return (
        <section
            className={`${styles.card} ${styles.passenger}`}
            id={`passenger-${number}`}
            tabIndex={-1}
        >
            <h2>Пассажир {number}</h2>
            <div className={styles.fields}>
                <div className={styles.field}>
                    <input
                        aria-label="Фамилия"
                        placeholder="Фамилия"
                        autoComplete="family-name"
                        defaultValue={initial?.surname}
                        required
                        {...field('surname')}
                    />
                    <FieldErrorMessage name={fieldName('surname')} message={message('surname')} />
                </div>
                <div className={styles.field}>
                    <input
                        aria-label="Имя"
                        placeholder="Имя"
                        autoComplete="given-name"
                        defaultValue={initial?.givenName}
                        required
                        {...field('givenName')}
                    />
                    <FieldErrorMessage
                        name={fieldName('givenName')}
                        message={message('givenName')}
                    />
                </div>
                <div className={styles.field}>
                    <input
                        aria-label="Отчество"
                        placeholder="Отчество"
                        defaultValue={initial?.patronymic}
                        disabled={noPatronymic}
                        {...field('patronymic')}
                    />
                    <FieldErrorMessage
                        name={fieldName('patronymic')}
                        message={message('patronymic')}
                    />
                </div>
                <label className={styles.noPatronymic}>
                    <input
                        type="checkbox"
                        checked={noPatronymic}
                        onChange={(event) => setNoPatronymic(event.target.checked)}
                    />
                    В документе нет отчества
                </label>
                <div className={styles.personalFields}>
                    <div className={styles.field}>
                        <MaskedDateField
                            className={styles.dateField}
                            label="Дата рождения"
                            initial={initial?.birthDate}
                            required
                            submitDisplayValue
                            {...field('birthDate')}
                        />
                        <FieldErrorMessage
                            name={fieldName('birthDate')}
                            message={message('birthDate')}
                        />
                    </div>
                    <PassengerSelect
                        label="Пол"
                        name={fieldName('gender')}
                        value={gender}
                        options={genders}
                        message={message('gender')}
                        onChange={(value) => {
                            setGender(value);
                            clearError(fieldName('gender'));
                        }}
                    />
                    <PassengerSelect
                        label="Гражданство"
                        name={fieldName('citizenship')}
                        value={citizenships[0]}
                        options={citizenships}
                        message={message('citizenship')}
                        onChange={() => {}}
                    />
                </div>
                <PassengerSelect
                    label="Тип документа"
                    name={fieldName('documentType')}
                    value={type}
                    options={documentTypes}
                    message={message('documentType')}
                    onChange={(value) => {
                        setSelectedType(documentTypes.find((item) => item === value));
                        clearError(fieldName('documentType'));
                        clearError(fieldName('documentNumber'));
                        clearError(fieldName('documentExpiry'));
                    }}
                />
                <div className={styles.field}>
                    <IMaskInput
                        key={type}
                        aria-label={numberLabel}
                        placeholder={
                            type === birthCertificate ? birthCertificateExample : numberLabel
                        }
                        value={numbers[type] ?? ''}
                        mask={documentMasks[type]}
                        definitions={documentDefinitions}
                        prepare={(value) =>
                            (type === birthCertificate
                                ? value.normalize('NFKC')
                                : value
                            ).toUpperCase()
                        }
                        onAccept={(value) =>
                            setNumbers((current) => ({ ...current, [type]: value }))
                        }
                        required
                        {...field('documentNumber')}
                    />
                    <FieldErrorMessage
                        name={fieldName('documentNumber')}
                        message={message('documentNumber')}
                    />
                </div>
                <div className={styles.field} hidden={type !== internationalPassport}>
                    <MaskedDateField
                        className={styles.dateField}
                        label="Срок действия"
                        initial={
                            savedType === internationalPassport
                                ? initial?.documentExpiry
                                : undefined
                        }
                        disabled={type !== internationalPassport}
                        submitDisplayValue
                        {...field('documentExpiry')}
                    />
                    <FieldErrorMessage
                        name={fieldName('documentExpiry')}
                        message={message('documentExpiry')}
                    />
                </div>
            </div>
            <Consent
                accepted={Boolean(initial)}
                name={fieldName('consent')}
                message={message('consent')}
            />
        </section>
    );
}

interface PassengerDetailsProps {
    count: number;
    international: boolean;
    initial?: PassengerDraft;
    submitting?: boolean;
    serverError?: FieldError;
    onComplete: (draft: PassengerDraft) => void;
}

export function PassengerDetails({
    count,
    international,
    initial,
    submitting,
    serverError,
    onComplete,
}: PassengerDetailsProps): ReactElement {
    const { hash } = useLocation();
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
    const passengerCount = Math.min(count, 30);
    const rejectedField = serverErrorField(serverError?.field);
    const errorFor = (name: string): string | undefined =>
        errors[name] ?? (name === rejectedField ? serverError?.message : undefined);

    useEffect(() => {
        if (/^#passenger-\d+$/.test(hash)) document.getElementById(hash.slice(1))?.focus();
    }, [hash]);

    function clearError(name: string): void {
        setErrors((previous) => (previous[name] ? { ...previous, [name]: undefined } : previous));
    }

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        if (submitting) return;
        const fields = new FormData(event.currentTarget);
        const passengers = Array.from({ length: passengerCount }, (_, index) => {
            const number = index + 1;
            const read = (name: string): FormDataEntryValue | string =>
                fields.get(`${name}-${number}`) ?? '';
            return {
                surname: read('surname'),
                givenName: read('givenName'),
                patronymic: read('patronymic'),
                birthDate: read('birthDate'),
                gender: read('gender'),
                citizenship: read('citizenship'),
                documentType: read('documentType'),
                documentNumber: read('documentNumber'),
                documentExpiry: read('documentExpiry'),
                consent: fields.has(`consent-${number}`),
            };
        });
        const result = passengerDetailsSchema.safeParse({
            email: fields.get('email') ?? '',
            phone: fields.get('phone') ?? '',
            consent: fields.has('consent'),
            passengers,
        });
        if (!result.success) {
            const fieldErrors: Record<string, string> = {};
            for (const { path, message } of result.error.issues) {
                const [field, index, passengerField] = path;
                const name =
                    field === 'passengers'
                        ? `${String(passengerField)}-${Number(index) + 1}`
                        : String(field);
                fieldErrors[name] ??= message;
            }
            setErrors(fieldErrors);
            const first = Object.keys(fieldErrors)[0];
            const input =
                document.getElementById(first) ?? event.currentTarget.elements.namedItem(first);
            if (input instanceof HTMLElement) input.focus();
            return;
        }
        setErrors({});
        onComplete(result.data);
    }

    return (
        <form
            id="passenger-details"
            className={styles.form}
            inert={submitting}
            noValidate
            onChange={(event) => {
                if (event.target instanceof HTMLInputElement && event.target.name)
                    clearError(event.target.name);
            }}
            onSubmit={submit}
        >
            <section className={styles.card}>
                <h2>Контактная информация</h2>
                <p>
                    На почту отправим билет, вышлем уведомления об изменениях в бронировании или в
                    других экстренных ситуациях
                </p>
                <div className={styles.contact}>
                    <div className={styles.contactField}>
                        <input
                            type="email"
                            aria-label="Электронная почта"
                            placeholder="Электронная почта"
                            autoComplete="email"
                            autoCapitalize="none"
                            spellCheck={false}
                            defaultValue={initial?.email}
                            required
                            {...fieldProps('email', errorFor('email'))}
                        />
                        <FieldErrorMessage name="email" message={errorFor('email')} />
                    </div>
                    <div className={styles.contactField}>
                        <PhoneInput
                            aria-label="Номер телефона"
                            defaultValue={initial?.phone}
                            required
                            {...fieldProps('phone', errorFor('phone'))}
                        />
                        <FieldErrorMessage name="phone" message={errorFor('phone')} />
                    </div>
                </div>
                <Consent accepted={Boolean(initial)} name="consent" message={errorFor('consent')} />
            </section>
            <div className={styles.notice}>
                <img src={alertTriangle} alt="" width={18} height={18} />
                <div className={styles.noticeText}>
                    <strong>Заполняйте данные как в документе</strong>
                    <p>
                        Чтобы не было сложностей при посадке на рейс или при заселении в отель,
                        данные должны совпадать
                    </p>
                </div>
            </div>
            {Array.from({ length: passengerCount }, (_, index) => (
                <PassengerFields
                    key={index + 1}
                    number={index + 1}
                    initial={initial?.passengers[index]}
                    international={international}
                    errorFor={errorFor}
                    clearError={clearError}
                />
            ))}
        </form>
    );
}
