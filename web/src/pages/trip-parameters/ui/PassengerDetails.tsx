import { useEffect } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { useLocation } from 'react-router';

import type { Passenger, PassengerDraft } from '../../../entities/passenger';
import alertTriangle from '../assets/alert-triangle.svg';
import styles from './PassengerDetails.module.css';

function Consent({ accepted = false }: { accepted?: boolean }): ReactElement {
    return (
        <label className={styles.consent}>
            <input type="checkbox" defaultChecked={accepted} required />
            <span>Я даю согласие на обработку персональных данных</span>
        </label>
    );
}

function PassengerFields({
    number,
    initial,
}: {
    number: number;
    initial?: Passenger;
}): ReactElement {
    return (
        <section className={styles.card} id={`passenger-${number}`} tabIndex={-1}>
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
                    className={styles.wide}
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
                />
                <label className={styles.control}>
                    <span>Дата рождения</span>
                    <input
                        type="date"
                        name={`birthDate-${number}`}
                        defaultValue={initial?.birthDate}
                        required
                    />
                </label>
                <div className={styles.gender} role="group" aria-label="Пол">
                    <label>
                        <input
                            type="radio"
                            name={`gender-${number}`}
                            required
                            value="female"
                            defaultChecked={initial?.gender === 'female'}
                        />
                        Ж
                    </label>
                    <label>
                        <input
                            type="radio"
                            name={`gender-${number}`}
                            required
                            value="male"
                            defaultChecked={initial?.gender === 'male'}
                        />
                        М
                    </label>
                </div>
                <label className={styles.control}>
                    <span>Гражданство</span>
                    <select
                        name={`citizenship-${number}`}
                        defaultValue={initial?.citizenship ?? 'Россия'}
                    >
                        <option>Россия</option>
                        <option>Другое</option>
                    </select>
                </label>
                <input
                    aria-label="Серия и номер паспорта"
                    placeholder="Серия и № паспорта"
                    name={`documentNumber-${number}`}
                    defaultValue={initial?.documentNumber}
                    required
                />
                <label className={styles.control}>
                    <span>Срок действия</span>
                    <input
                        type="date"
                        name={`documentExpiry-${number}`}
                        defaultValue={initial?.documentExpiry}
                    />
                </label>
                <label className={styles.control}>
                    <span>Тип документа</span>
                    <select
                        name={`documentType-${number}`}
                        defaultValue={initial?.documentType ?? 'Паспорт РФ'}
                    >
                        <option>Паспорт РФ</option>
                        <option>Загранпаспорт</option>
                        <option>Другой документ</option>
                    </select>
                </label>
            </div>
            <Consent accepted={Boolean(initial)} />
        </section>
    );
}

interface PassengerDetailsProps {
    count: number;
    initial?: PassengerDraft;
    onComplete: (draft: PassengerDraft) => void;
}

export function PassengerDetails({
    count,
    initial,
    onComplete,
}: PassengerDetailsProps): ReactElement {
    const { hash } = useLocation();
    const passengerCount = Math.min(count, 30);

    useEffect(() => {
        if (/^#passenger-\d+$/.test(hash)) document.getElementById(hash.slice(1))?.focus();
    }, [hash]);

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const read = (name: string): string => String(fields.get(name) ?? '').trim();
        const passengers = Array.from({ length: passengerCount }, (_, index): Passenger => {
            const number = index + 1;
            return {
                surname: read(`surname-${number}`),
                givenName: read(`givenName-${number}`),
                patronymic: read(`patronymic-${number}`),
                birthDate: read(`birthDate-${number}`),
                gender: read(`gender-${number}`) === 'female' ? 'female' : 'male',
                citizenship: read(`citizenship-${number}`),
                documentType: read(`documentType-${number}`),
                documentNumber: read(`documentNumber-${number}`),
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
                />
            ))}
        </form>
    );
}
