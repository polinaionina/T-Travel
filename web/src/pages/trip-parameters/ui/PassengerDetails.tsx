import { useEffect, useId, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { IMaskInput } from 'react-imask';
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
const documentDefinitions = { R: /[IVX]/, L: /[А-ЯЁ]/ };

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
}: {
    number: number;
    initial?: Passenger;
    international: boolean;
    validationAttempted: boolean;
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
                <input
                    aria-label="Имя"
                    placeholder="Имя"
                    autoComplete="given-name"
                    name={`givenName-${number}`}
                    defaultValue={initial?.givenName}
                    pattern={String.raw`.*\S.*`}
                    required
                />
                <input
                    aria-label="Отчество"
                    placeholder="Отчество"
                    name={`patronymic-${number}`}
                    defaultValue={initial?.patronymic}
                    disabled={noPatronymic}
                />
                <label className={styles.noPatronymic}>
                    <input
                        type="checkbox"
                        checked={noPatronymic}
                        onChange={(event) => setNoPatronymic(event.target.checked)}
                    />
                    В документе нет отчества
                </label>
                <div className={styles.birthAndGender}>
                    <MaskedDateField
                        className={styles.dateField}
                        label="Дата рождения"
                        name={`birthDate-${number}`}
                        initial={initial?.birthDate}
                        max={todayIso()}
                        required
                    />
                    <PassengerSelect
                        label="Пол"
                        name={`gender-${number}`}
                        value={gender}
                        options={genders}
                        invalid={genderMissing}
                        onChange={setGender}
                    />
                    {genderMissing && (
                        <p className={styles.genderError} role="alert">
                            Выберите пол
                        </p>
                    )}
                </div>
                <PassengerSelect
                    label="Гражданство"
                    name={`citizenship-${number}`}
                    value={citizenships[0]}
                    options={citizenships}
                    onChange={() => {}}
                />
                <PassengerSelect
                    label="Тип документа"
                    name={`documentType-${number}`}
                    value={type}
                    options={documentTypes}
                    onChange={(value) =>
                        setSelectedType(documentTypes.find((item) => item === value))
                    }
                />
                <IMaskInput
                    key={type}
                    aria-label={numberLabel}
                    placeholder={numberLabel}
                    name={`documentNumber-${number}`}
                    value={numbers[type] ?? ''}
                    mask={documentMasks[type]}
                    definitions={documentDefinitions}
                    prepare={(value) => value.toUpperCase()}
                    onAccept={(value) => setNumbers((current) => ({ ...current, [type]: value }))}
                    pattern={documentPatterns[type]}
                    title="Укажите серию и номер через пробел"
                    required
                />
                <MaskedDateField
                    className={styles.dateField}
                    label="Срок действия"
                    name={`documentExpiry-${number}`}
                    initial={
                        savedType === internationalPassport ? initial?.documentExpiry : undefined
                    }
                    disabled={type !== internationalPassport}
                />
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
    onComplete: (draft: PassengerDraft) => void;
}

export function PassengerDetails({
    count,
    international,
    initial,
    submitting,
    onComplete,
}: PassengerDetailsProps): ReactElement {
    const { hash } = useLocation();
    const [validationAttempted, setValidationAttempted] = useState(false);
    const passengerCount = Math.min(count, 30);

    useEffect(() => {
        if (/^#passenger-\d+$/.test(hash)) document.getElementById(hash.slice(1))?.focus();
    }, [hash]);

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        if (submitting) return;
        setValidationAttempted(true);
        const fields = new FormData(event.currentTarget);
        const read = (name: string): string => String(fields.get(name) ?? '').trim();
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
                    <PhoneInput
                        aria-label="Номер телефона"
                        name="phone"
                        defaultValue={initial?.phone}
                        required
                    />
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
                />
            ))}
        </form>
    );
}
