import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { IMask, IMaskInput } from 'react-imask';
import { useLocation } from 'react-router';

import { internationalPassport } from '../../../entities/passenger';
import type { Passenger, PassengerDraft } from '../../../entities/passenger';
import { MaskedDateField } from '../../../shared/ui/text-field/MaskedDateField';
import { PhoneInput } from '../../../shared/ui/text-field/PhoneInput';
import alertTriangle from '../assets/alert-triangle.svg';
import { todayIso } from '../model/trip-parameters';
import { OptionSelect } from '../../../shared/ui/option-select/OptionSelect';
import styles from './PassengerDetails.module.css';

const passport = 'Паспорт РФ';
const birthCertificate = 'Свидетельство о рождении';
const documentTypes = [passport, internationalPassport, birthCertificate] as const;
const documentLabels = {
    [passport]: 'паспорта',
    [internationalPassport]: 'загранпаспорта',
    [birthCertificate]: 'свидетельства',
};
const genders = ['Мужской', 'Женский'] as const;
const citizenships = ['Россия'] as const;
type DocumentType = (typeof documentTypes)[number];
const documentMasks = {
    [passport]: '0000 000000',
    [internationalPassport]: '00 0000000',
    [birthCertificate]: 'R[R][R][R]-LL 000000',
};
const documentPatterns = {
    [passport]: '\\d{4} \\d{6}',
    [internationalPassport]: '\\d{2} \\d{7}',
    [birthCertificate]: '[IVX]{1,4}\\x2D[А-ЯЁ]{2} \\d{6}',
};
const documentDefinitions = {
    R: IMask.createMask({
        mask: /^[IVX]?$/,
        prepareChar: (value) => value.replaceAll('І', 'I').replaceAll('Х', 'X'),
    }),
    L: /[А-ЯЁ]/,
};
const birthCertificateExample = 'IV-АБ 123456';
const phonePattern = /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/;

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

interface PassengerFieldError {
    message?: string;
    fieldName?: string;
}

function parseServerField(
    field?: string,
): { type: 'passenger' | 'contact'; index: number; name: string } | undefined {
    if (!field) return undefined;
    const passengerMatch = field.match(/^passengers\[(\d+)\]\.(\w+)$/);
    if (passengerMatch) {
        return {
            type: 'passenger',
            index: Number(passengerMatch[1]),
            name: passengerMatch[2],
        };
    }
    const contactMatch = field.match(/^contacts\.(\w+)$/);
    if (contactMatch) {
        return { type: 'contact', index: -1, name: contactMatch[1] };
    }
    return undefined;
}

function toPassengerError(
    error: FieldError | undefined,
    number: number,
): PassengerFieldError | undefined {
    const parsed = parseServerField(error?.field);
    if (!parsed || parsed.type !== 'passenger' || parsed.index !== number - 1) return undefined;
    const fieldName = serverFieldToFormName[parsed.name];
    if (!fieldName) return undefined;
    return { fieldName, message: error?.message };
}

function toContactError(error: FieldError | undefined): PassengerFieldError | undefined {
    const parsed = parseServerField(error?.field);
    if (!parsed || parsed.type !== 'contact') return undefined;
    const fieldName = serverFieldToFormName[parsed.name];
    if (!fieldName) return undefined;
    return { fieldName, message: error?.message };
}

function FieldErrorMessage({ error }: { error?: PassengerFieldError }): ReactElement | null {
    if (!error?.message) return null;
    return (
        <p className={styles.serverError} role="alert">
            {error.message}
        </p>
    );
}

function PassengerSelect({
    name,
    label,
    value,
    options,
    onChange,
    invalid,
}: {
    name: string;
    label: string;
    value: string;
    options: readonly string[];
    onChange: (value: string) => void;
    invalid?: boolean;
}): ReactElement {
    return (
        <>
            <input type="hidden" name={name} value={value} />
            <OptionSelect
                label={label}
                value={value}
                options={options}
                onChange={onChange}
                triggerId={name}
                appearance="field"
                invalid={invalid}
            />
        </>
    );
}

function Consent({
    accepted = false,
    validationAttempted,
}: {
    accepted?: boolean;
    validationAttempted: boolean;
}): ReactElement {
    const [checked, setChecked] = useState(accepted);
    const errorId = useId();
    const missingConsent = validationAttempted && !checked;

    return (
        <div className={styles.consentField}>
            <label className={styles.consent}>
                <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => setChecked(event.target.checked)}
                    required
                    aria-invalid={missingConsent || undefined}
                    aria-describedby={missingConsent ? errorId : undefined}
                />
                <span>
                    Я даю согласие на{' '}
                    <span className={styles.consentSubject}>обработку персональных данных</span>
                </span>
            </label>
            {missingConsent && (
                <p id={errorId} className={styles.consentError}>
                    Чтобы продолжить, дайте согласие на обработку персональных данных
                </p>
            )}
        </div>
    );
}

function PassengerFields({
    number,
    initial,
    international,
    validationAttempted,
    serverError,
}: {
    number: number;
    initial?: Passenger;
    international: boolean;
    validationAttempted: boolean;
    serverError?: PassengerFieldError;
}): ReactElement {
    const [noPatronymic, setNoPatronymic] = useState(Boolean(initial && !initial.patronymic));
    const [gender, setGender] = useState(
        initial ? (initial.gender === 'female' ? genders[1] : genders[0]) : '',
    );
    const genderMissing = validationAttempted && !gender;
    const savedType = documentTypes.find((type) => type === initial?.documentType);
    const [selectedType, setSelectedType] = useState<DocumentType | undefined>(savedType);
    const type = selectedType ?? (international ? internationalPassport : passport);
    const [numbers, setNumbers] = useState<Partial<Record<DocumentType, string>>>(() =>
        initial ? { [type]: initial.documentNumber } : {},
    );
    const numberLabel = `Серия и № ${documentLabels[type]}`;
    const fieldError = (name: string): PassengerFieldError | undefined =>
        serverError?.fieldName === name ? serverError : undefined;

    return (
        <section
            className={`${styles.card} ${styles.passenger}`}
            id={`passenger-${number}`}
            tabIndex={-1}
        >
            <h2>Пассажир {number}</h2>
            <div className={styles.fields}>
                <input
                    aria-label="Фамилия"
                    placeholder="Фамилия"
                    autoComplete="family-name"
                    name={`surname-${number}`}
                    defaultValue={initial?.surname}
                    pattern={String.raw`.*\S.*`}
                    required
                />
                <FieldErrorMessage error={fieldError('surname')} />
                <input
                    aria-label="Имя"
                    placeholder="Имя"
                    autoComplete="given-name"
                    name={`givenName-${number}`}
                    defaultValue={initial?.givenName}
                    pattern={String.raw`.*\S.*`}
                    required
                />
                <FieldErrorMessage error={fieldError('givenName')} />
                <input
                    aria-label="Отчество"
                    placeholder="Отчество"
                    name={`patronymic-${number}`}
                    defaultValue={initial?.patronymic}
                    disabled={noPatronymic}
                />
                <FieldErrorMessage error={fieldError('patronymic')} />
                <label className={styles.noPatronymic}>
                    <input
                        type="checkbox"
                        checked={noPatronymic}
                        onChange={(event) => setNoPatronymic(event.target.checked)}
                    />
                    В документе нет отчества
                </label>
                <div className={styles.personalFields}>
                    <div>
                        <MaskedDateField
                            className={styles.dateField}
                            label="Дата рождения"
                            name={`birthDate-${number}`}
                            initial={initial?.birthDate}
                            max={todayIso()}
                            required
                        />
                        <FieldErrorMessage error={fieldError('birthDate')} />
                    </div>
                    <div>
                        <PassengerSelect
                            label="Пол"
                            name={`gender-${number}`}
                            value={gender}
                            options={genders}
                            invalid={genderMissing}
                            onChange={setGender}
                        />
                        <FieldErrorMessage error={fieldError('gender')} />
                        {genderMissing && (
                            <p className={styles.genderError} role="alert">
                                Выберите пол
                            </p>
                        )}
                    </div>
                    <div>
                        <PassengerSelect
                            label="Гражданство"
                            name={`citizenship-${number}`}
                            value={citizenships[0]}
                            options={citizenships}
                            onChange={() => {}}
                        />
                        <FieldErrorMessage error={fieldError('citizenship')} />
                    </div>
                </div>
                <PassengerSelect
                    label="Тип документа"
                    name={`documentType-${number}`}
                    value={type}
                    options={documentTypes}
                    onChange={(value) =>
                        setSelectedType(documentTypes.find((item) => item === value))
                    }
                />
                <FieldErrorMessage error={fieldError('documentType')} />
                <IMaskInput
                    key={type}
                    aria-label={numberLabel}
                    placeholder={type === birthCertificate ? birthCertificateExample : numberLabel}
                    name={`documentNumber-${number}`}
                    value={numbers[type] ?? ''}
                    mask={documentMasks[type]}
                    definitions={documentDefinitions}
                    prepare={(value) =>
                        (type === birthCertificate ? value.normalize('NFKC') : value).toUpperCase()
                    }
                    onAccept={(value) => setNumbers((current) => ({ ...current, [type]: value }))}
                    inputRef={(input: HTMLInputElement | null) => {
                        input?.setAttribute('pattern', documentPatterns[type]);
                    }}
                    title={
                        type === birthCertificate
                            ? `Введите серию и номер, например ${birthCertificateExample}`
                            : 'Укажите серию и номер через пробел'
                    }
                    required
                />
                <FieldErrorMessage error={fieldError('documentNumber')} />
                <MaskedDateField
                    className={styles.dateField}
                    label="Срок действия"
                    name={`documentExpiry-${number}`}
                    initial={
                        savedType === internationalPassport ? initial?.documentExpiry : undefined
                    }
                    disabled={type !== internationalPassport}
                />
                <FieldErrorMessage error={fieldError('documentExpiry')} />
            </div>
            <Consent accepted={Boolean(initial)} validationAttempted={validationAttempted} />
        </section>
    );
}

interface PassengerDetailsProps {
    count: number;
    international: boolean;
    initial?: PassengerDraft;
    submitting?: boolean;
    serverError?: FieldError;
    onValidityChange: (valid: boolean) => void;
    onComplete: (draft: PassengerDraft) => void;
}

export function PassengerDetails({
    count,
    international,
    initial,
    submitting,
    serverError,
    onValidityChange,
    onComplete,
}: PassengerDetailsProps): ReactElement {
    const { hash } = useLocation();
    const formRef = useRef<HTMLFormElement>(null);
    const [validationAttempted, setValidationAttempted] = useState(false);
    const [phoneError, setPhoneError] = useState('');
    const passengerCount = Math.min(count, 30);
    const contactError = toContactError(serverError);
    const passengerErrors = Array.from({ length: passengerCount }, (_, index) =>
        toPassengerError(serverError, index + 1),
    );

    useEffect(() => {
        if (/^#passenger-\d+$/.test(hash)) document.getElementById(hash.slice(1))?.focus();
    }, [hash]);

    useLayoutEffect(() => {
        const form = formRef.current;
        if (!form) return;

        const updateValidity = (): void => {
            const fields = new FormData(form);
            const hasPassengerDetails = Array.from({ length: passengerCount }, (_, index) => {
                const number = index + 1;
                return fields.get(`birthDate-${number}`) && fields.get(`gender-${number}`);
            }).every(Boolean);
            onValidityChange(
                form.matches(':valid') &&
                    phonePattern.test(String(fields.get('phone') ?? '').trim()) &&
                    hasPassengerDetails,
            );
        };

        // The date and select components update hidden inputs when their values change.
        const observer = new MutationObserver(updateValidity);
        observer.observe(form, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ['value', 'disabled', 'pattern'],
        });
        form.addEventListener('input', updateValidity);
        form.addEventListener('change', updateValidity);
        updateValidity();

        return () => {
            observer.disconnect();
            form.removeEventListener('input', updateValidity);
            form.removeEventListener('change', updateValidity);
            onValidityChange(false);
        };
    }, [onValidityChange, passengerCount]);

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        if (submitting) return;
        setValidationAttempted(true);
        const fields = new FormData(event.currentTarget);
        const read = (name: string): string => String(fields.get(name) ?? '').trim();

        const phone = read('phone');
        const phoneValid = phonePattern.test(phone);
        setPhoneError(phoneValid ? '' : 'Введите 10 цифр номера телефона после +7');
        if (!phoneValid) {
            const phoneInput = event.currentTarget.elements.namedItem('phone');
            if (phoneInput instanceof HTMLElement) phoneInput.focus();
            return;
        }

        for (let number = 1; number <= passengerCount; number++) {
            if (!read(`gender-${number}`)) {
                document.getElementById(`gender-${number}`)?.focus();
                return;
            }
        }
        const passengers = Array.from({ length: passengerCount }, (_, index): Passenger => {
            const number = index + 1;
            const type =
                documentTypes.find((type) => type === read(`documentType-${number}`)) ?? passport;
            return {
                surname: read(`surname-${number}`),
                givenName: read(`givenName-${number}`),
                patronymic: read(`patronymic-${number}`),
                birthDate: read(`birthDate-${number}`),
                gender: read(`gender-${number}`) === genders[1] ? 'female' : 'male',
                citizenship: read(`citizenship-${number}`),
                documentType: type,
                documentNumber: read(`documentNumber-${number}`),
                documentExpiry: read(`documentExpiry-${number}`),
            };
        });
        onComplete({ email: read('email'), phone: read('phone'), passengers });
    }

    return (
        <form
            ref={formRef}
            id="passenger-details"
            className={styles.form}
            inert={submitting}
            data-validation-attempted={validationAttempted ? 'true' : undefined}
            onInvalidCapture={() => setValidationAttempted(true)}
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
                            name="email"
                            defaultValue={initial?.email}
                            required
                        />
                        <FieldErrorMessage
                            error={contactError?.fieldName === 'email' ? contactError : undefined}
                        />
                    </div>
                    <div className={styles.contactField}>
                        <PhoneInput
                            aria-label="Номер телефона"
                            name="phone"
                            defaultValue={initial?.phone}
                            required
                        />
                        {phoneError && (
                            <p className={styles.serverError} role="alert">
                                {phoneError}
                            </p>
                        )}
                        <FieldErrorMessage
                            error={contactError?.fieldName === 'phone' ? contactError : undefined}
                        />
                    </div>
                </div>
                <Consent accepted={Boolean(initial)} validationAttempted={validationAttempted} />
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
                    validationAttempted={validationAttempted}
                    serverError={passengerErrors[index]}
                />
            ))}
        </form>
    );
}
