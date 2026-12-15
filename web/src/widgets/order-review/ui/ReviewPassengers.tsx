import { useId, useState } from 'react';
import type { ReactElement } from 'react';

import { internationalPassport } from '../../../entities/passenger';
import type { Passenger } from '../../../entities/passenger';
import { priceLabel } from '../../../shared/lib/price-label';
import { Button } from '../../../shared/ui/button';
import styles from './OrderReview.module.css';
import { ReviewSection } from './ReviewSection';

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
});

function PassengerCard({
    passenger,
    number,
}: {
    passenger: Passenger;
    number: number;
}): ReactElement {
    const name = [passenger.surname, passenger.givenName, passenger.patronymic]
        .filter(Boolean)
        .join(' ');

    return (
        <section className={styles.passenger}>
            <h3>Пассажир {number}</h3>
            <div>
                <p className={styles.passengerName}>{name}</p>
                <p className={styles.muted}>
                    Пол {passenger.gender === 'female' ? 'женский' : 'мужской'}
                </p>
            </div>
            <dl className={styles.passengerAttributes}>
                <div>
                    <dt>Дата рождения</dt>
                    <dd>{dateFormat.format(new Date(passenger.birthDate))}</dd>
                </div>
                <div>
                    <dt>Тип документа</dt>
                    <dd>{passenger.documentType}</dd>
                </div>
                <div>
                    <dt>Номер документа</dt>
                    <dd>{passenger.documentNumber}</dd>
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
    total,
    paymentDisabled,
    showPaymentHint,
}: {
    passengers: readonly Passenger[];
    total: number;
    paymentDisabled: boolean;
    showPaymentHint: boolean;
}): ReactElement {
    const [paymentMessage, setPaymentMessage] = useState(false);
    const hintId = useId();

    return (
        <aside className={styles.passengers} aria-label="Данные пассажиров и оплата">
            <ReviewSection title="Данные пассажиров">
                {passengers.map((passenger, index) => (
                    <PassengerCard key={index + 1} passenger={passenger} number={index + 1} />
                ))}
            </ReviewSection>
            <div className={styles.payment}>
                <div className={styles.row}>
                    <span>Итого</span>
                    <strong>{priceLabel(total)}</strong>
                </div>
                {paymentMessage && (
                    <p className={styles.muted} role="status">
                        Оплата пока недоступна.
                    </p>
                )}
                <div className={styles.paymentAction}>
                    <Button
                        className={styles.paymentButton}
                        disabled={paymentDisabled}
                        aria-describedby={showPaymentHint ? hintId : undefined}
                        onClick={() => setPaymentMessage(true)}
                    >
                        Перейти к оплате
                    </Button>
                    {showPaymentHint && (
                        <p className={styles.paymentHint} id={hintId}>
                            Оплата станет доступна после подтверждения всех компонентов
                        </p>
                    )}
                </div>
            </div>
        </aside>
    );
}
