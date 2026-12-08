import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';

import { Button } from '../../../shared/ui/button';
import addPassenger from '../assets/offers/add-passenger.svg?no-inline';
import deletePassenger from '../assets/offers/delete-passenger.svg?no-inline';
import styles from './PassengerDetails.module.css';

function Consent(): ReactElement {
    return (
        <label className={styles.consent}>
            <input type="checkbox" required />
            <span>Я даю согласие на обработку персональных данных</span>
        </label>
    );
}

function PassengerFields({
    id,
    index,
    removable,
    onRemove,
}: {
    id: number;
    index: number;
    removable: boolean;
    onRemove: () => void;
}): ReactElement {
    return (
        <section className={styles.card}>
            <header className={styles.heading}>
                <h2>Пассажир {index + 1}</h2>
                <button
                    type="button"
                    disabled={!removable}
                    onClick={onRemove}
                    aria-label={`Удалить пассажира ${index + 1}`}
                >
                    <img alt="" src={deletePassenger} width={20} height={20} />
                </button>
            </header>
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
                        <input type="radio" name={`gender-${id}`} required value="female" />Ж
                    </label>
                    <label>
                        <input type="radio" name={`gender-${id}`} required value="male" />М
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
    const [passengers, setPassengers] = useState(() =>
        Array.from({ length: Math.min(count, 30) }, (_, index) => index + 1),
    );
    const [nextId, setNextId] = useState(passengers.length + 1);
    const [completed, setCompleted] = useState(false);

    function add(): void {
        setPassengers((previous) => [...previous, nextId]);
        setNextId((previous) => previous + 1);
        setCompleted(false);
    }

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
            {passengers.map((id, index) => (
                <PassengerFields
                    key={id}
                    id={id}
                    index={index}
                    removable={passengers.length > 1}
                    onRemove={() => {
                        setPassengers((previous) =>
                            previous.filter((passenger) => passenger !== id),
                        );
                        setCompleted(false);
                    }}
                />
            ))}
            <Button className={styles.add} variant="secondary" onClick={add}>
                <img alt="" src={addPassenger} width={13} height={13} />
                Добавить пассажира
            </Button>
            {completed && <p role="status">Данные заполнены. Проверка заказа пока недоступна.</p>}
        </form>
    );
}
