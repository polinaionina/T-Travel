import { useEffect, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { useLocation } from 'react-router';

import { internationalPassport } from '../../../entities/passenger';
import type { Passenger, PassengerDraft } from '../../../entities/passenger';
import alertTriangle from '../assets/alert-triangle.svg';
import { todayIso } from '../model/trip-parameters';
import { InsuranceSelect } from './InsuranceSelect';
import { PassengerDateField } from './PassengerDateField';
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
const citizenships = ['Россия', 'Беларусь', 'Казахстан'] as const;
type DocumentType = (typeof documentTypes)[number];
const documentPatterns = {
    [passport]: '\\d{4} ?\\d{6}|(?=.*[^\\d ])\\S+ +\\S+',
    [internationalPassport]: '\\d{2} ?\\d{7}|(?=.*[^\\d ])\\S+ +\\S+',
    [birthCertificate]: '\\D+\\d{6}|\\S+ +\\S+',
};

function documentNumber(value: string, type: DocumentType): string {
    const compact = value.replace(/\s/g, '');
    const parts =
        type === passport
            ? /^(\d{4})(\d{1,6})$/.exec(compact)
            : type === internationalPassport
              ? /^(\d{2})(\d{1,7})$/.exec(compact)
              : /^(\D+)(\d{1,6})$/.exec(compact);
    return parts ? `${parts[1]} ${parts[2]}` : value;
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
            <InsuranceSelect
                label={label}
                value={value}
                options={options}
                onChange={onChange}
                triggerId={name}
                triggerClassName={styles.selectTrigger}
                invalid={invalid}
            />
        </>
    );
}

function Consent({ accepted = false }: { accepted?: boolean }): ReactElement {
    return (
        <label className={styles.consent}>
            <input type="checkbox" defaultChecked={accepted} required />
            <span>
                Я даю согласие на{' '}
                <span className={styles.consentSubject}>обработку персональных данных</span>
            </span>
        </label>
    );
}

function PassengerFields({
    number,
    initial,
    international,
    genderMissing,
    onGenderChange,
}: {
    number: number;
    initial?: Passenger;
    international: boolean;
    genderMissing: boolean;
    onGenderChange: () => void;
}): ReactElement {
    const [noPatronymic, setNoPatronymic] = useState(Boolean(initial && !initial.patronymic));
    const [gender, setGender] = useState(
        initial ? (initial.gender === 'female' ? genders[1] : genders[0]) : '',
    );
    const [citizenship, setCitizenship] = useState(initial?.citizenship ?? citizenships[0]);
    const savedType = documentTypes.find((type) => type === initial?.documentType);
    const [selectedType, setSelectedType] = useState<DocumentType | undefined>(savedType);
    const type = selectedType ?? (international ? internationalPassport : passport);
    const [numbers, setNumbers] = useState<Partial<Record<DocumentType, string>>>(() =>
        initial ? { [type]: documentNumber(initial.documentNumber, type) } : {},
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
                    required
                />
                <input
                    aria-label="Имя"
                    placeholder="Имя"
                    autoComplete="given-name"
                    name={`givenName-${number}`}
                    defaultValue={initial?.givenName}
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
                    <PassengerDateField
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
                        onChange={(value) => {
                            setGender(value);
                            onGenderChange();
                        }}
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
                    value={citizenship}
                    options={citizenships}
                    onChange={setCitizenship}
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
                <input
                    aria-label={numberLabel}
                    placeholder={numberLabel}
                    name={`documentNumber-${number}`}
                    value={numbers[type] ?? ''}
                    onChange={(event) => {
                        const input = event.currentTarget;
                        const value = documentNumber(input.value, type);
                        if (value !== input.value && input.selectionStart !== null) {
                            let remaining = input.value
                                .slice(0, input.selectionStart)
                                .replace(/\s/g, '').length;
                            let position = 0;
                            while (remaining > 0) {
                                if (value[position] !== ' ') remaining--;
                                position++;
                            }
                            input.value = value;
                            input.setSelectionRange(position, position);
                        }
                        setNumbers((current) => ({ ...current, [type]: value }));
                    }}
                    pattern={documentPatterns[type]}
                    title="Укажите серию и номер через пробел"
                    required
                />
                <PassengerDateField
                    label="Срок действия"
                    name={`documentExpiry-${number}`}
                    initial={
                        savedType === internationalPassport ? initial?.documentExpiry : undefined
                    }
                    disabled={type !== internationalPassport}
                />
            </div>
            <Consent accepted={Boolean(initial)} />
        </section>
    );
}

interface PassengerDetailsProps {
    count: number;
    international: boolean;
    initial?: PassengerDraft;
    onComplete: (draft: PassengerDraft) => void;
}

export function PassengerDetails({
    count,
    international,
    initial,
    onComplete,
}: PassengerDetailsProps): ReactElement {
    const { hash } = useLocation();
    const [missingGender, setMissingGender] = useState<number>();
    const passengerCount = Math.min(count, 30);

    useEffect(() => {
        if (/^#passenger-\d+$/.test(hash)) document.getElementById(hash.slice(1))?.focus();
    }, [hash]);

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const read = (name: string): string => String(fields.get(name) ?? '').trim();
        for (let number = 1; number <= passengerCount; number++) {
            if (!read(`gender-${number}`)) {
                setMissingGender(number);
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
                documentNumber: documentNumber(read(`documentNumber-${number}`), type).replace(
                    /\s+/g,
                    ' ',
                ),
                documentExpiry: read(`documentExpiry-${number}`),
            };
        });
        onComplete({ email: read('email'), phone: read('phone'), passengers });
    }

    return (
        <form id="passenger-details" className={styles.form} onSubmit={submit}>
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
                        name="email"
                        defaultValue={initial?.email}
                        required
                    />
                    <input
                        type="tel"
                        aria-label="Номер телефона"
                        placeholder="Номер телефона"
                        autoComplete="tel"
                        name="phone"
                        defaultValue={initial?.phone}
                        required
                    />
                </div>
                <Consent accepted={Boolean(initial)} />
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
                    genderMissing={missingGender === index + 1}
                    onGenderChange={() => {
                        if (missingGender === index + 1) setMissingGender(undefined);
                    }}
                />
            ))}
        </form>
    );
}
