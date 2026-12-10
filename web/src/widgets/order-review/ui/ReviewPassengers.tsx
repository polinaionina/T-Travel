import { useState } from 'react';
import type { ReactElement } from 'react';

import { internationalPassport } from '../../../entities/passenger';
import type { Passenger } from '../../../entities/passenger';
import { priceLabel } from '../../../shared/lib/price-label';
import { Button } from '../../../shared/ui/button';
import styles from './OrderReview.module.css';
import { ReviewEditLink } from './ReviewEditLink';

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
});

function documentLabel(value: string): string {
    const number = value.replace(/\s/g, '');
    return number.length > 4 ? `${number.slice(0, 4)}\u00a0******` : '******';
}

function PassengerCard({
    passenger,
    number,
    editPath,
}: {
    passenger: Passenger;
    number: number;
    editPath: string;
}): ReactElement {
    const name = [passenger.surname, passenger.givenName, passenger.patronymic]
        .filter(Boolean)
        .join(' ');

    return (
        <section className={styles.passenger}>
            <h3>Пассажир {number}</h3>
            <div className={styles.row}>
                <div>
                    <p className={styles.passengerName}>{name}</p>
                    <p className={styles.muted}>
                        Пол {passenger.gender === 'female' ? 'женский' : 'мужской'}
                    </p>
                </div>
                <ReviewEditLink
                    to={`${editPath}#passenger-${number}`}
                    label={`Изменить данные пассажира ${number}`}
                />
            </div>
            <dl className={styles.passengerAttributes}>
                <div>
                    <dt>Дата рождения</dt>
                    <dd>{dateFormat.format(new Date(passenger.birthDate))}</dd>
                </div>
                <div>
                    <dt>Гражданство</dt>
                    <dd>{passenger.citizenship}</dd>
                </div>
                <div>
                    <dt>Тип документа</dt>
                    <dd>{passenger.documentType}</dd>
                </div>
                <div>
                    <dt>Номер документа</dt>
                    <dd>{documentLabel(passenger.documentNumber)}</dd>
                </div>
                {passenger.documentType === internationalPassport && (
                    <div>
                        <dt>Действителен до</dt>
                        <dd>
                            {passenger.documentExpiry
                                ? dateFormat.format(new Date(passenger.documentExpiry))
                                : '—'}
                        </dd>
                    </div>
                )}
            </dl>
        </section>
    );
}

export function ReviewPassengers({
    passengers,
    editPath,
    total,
}: {
    passengers: readonly Passenger[];
    editPath: string;
    total: number;
}): ReactElement {
    const [paymentMessage, setPaymentMessage] = useState(false);

    return (
        <aside className={styles.passengers} aria-labelledby="review-passengers-heading">
            <h2 id="review-passengers-heading">Данные пассажиров</h2>
            <div className={styles.passengerPanel}>
                {passengers.map((passenger, index) => (
                    <PassengerCard
                        key={index + 1}
                        passenger={passenger}
                        number={index + 1}
                        editPath={editPath}
                    />
                ))}
                <div className={styles.payment}>
                    <div className={styles.row}>
                        <span>Итого</span>
                        <strong>{priceLabel(total)}</strong>
                    </div>
                    <Button onClick={() => setPaymentMessage(true)}>Перейти к оплате</Button>
                    {paymentMessage && (
                        <p className={styles.muted} role="status">
                            Оплата пока недоступна.
                        </p>
                    )}
                </div>
            </div>
        </aside>
    );
}
