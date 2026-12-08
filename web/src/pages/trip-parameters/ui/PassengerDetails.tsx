import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';

import styles from './PassengerDetails.module.css';

function Consent(): ReactElement {
    return (
        <label className={styles.consent}>
            <input type="checkbox" required />
            <span>Я даю согласие на обработку персональных данных</span>
        </label>
    );
}

function PassengerFields({ number }: { number: number }): ReactElement {
    return (
        <section className={styles.card}>
            <h2>Пассажир {number}</h2>
            <div className={styles.fields}>
                <input
                    aria-label="Фамилия"
                    placeholder="Фамилия"
                    autoComplete="family-name"
                    required
                />
                <input
                    className={styles.wide}
                    aria-label="Имя"
                    placeholder="Имя"
                    autoComplete="given-name"
                    required
                />
                <input aria-label="Отчество" placeholder="Отчество" />
                <label className={styles.control}>
                    <span>Дата рождения</span>
                    <input type="date" required />
                </label>
                <div className={styles.gender} role="group" aria-label="Пол">
                    <label>
                        <input type="radio" name={`gender-${number}`} required value="female" />Ж
                    </label>
                    <label>
                        <input type="radio" name={`gender-${number}`} required value="male" />М
                    </label>
                </div>
                <label className={styles.control}>
                    <span>Гражданство</span>
                    <select defaultValue="Россия">
                        <option>Россия</option>
                        <option>Другое</option>
                    </select>
                </label>
                <input
                    aria-label="Серия и номер паспорта"
                    placeholder="Серия и № паспорта"
                    required
                />
                <label className={styles.control}>
                    <span>Срок действия</span>
                    <input type="date" />
                </label>
                <label className={styles.control}>
                    <span>Тип документа</span>
                    <select defaultValue="Паспорт РФ">
                        <option>Паспорт РФ</option>
                        <option>Загранпаспорт</option>
                        <option>Другой документ</option>
                    </select>
                </label>
            </div>
            <Consent />
        </section>
    );
}

export function PassengerDetails({ count }: { count: number }): ReactElement {
    const [completed, setCompleted] = useState(false);

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        setCompleted(true);
    }

    return (
        <form
            id="passenger-details"
            className={styles.form}
            onSubmit={submit}
            onChange={() => setCompleted(false)}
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
                        required
                    />
                    <input
                        type="tel"
                        aria-label="Номер телефона"
                        placeholder="Номер телефона"
                        autoComplete="tel"
                        required
                    />
                </div>
                <Consent />
            </section>
            <div className={styles.notice}>
                <strong>Заполняйте данные как в документе</strong>
                <p>
                    Чтобы не было сложностей при посадке на рейс или при заселении в отель, данные
                    должны совпадать
                </p>
            </div>
            {Array.from({ length: Math.min(count, 30) }, (_, index) => (
                <PassengerFields key={index + 1} number={index + 1} />
            ))}
            {completed && <p role="status">Данные заполнены. Проверка заказа пока недоступна.</p>}
        </form>
    );
}
