import { useId, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';

import { internationalPassport } from '../../../entities/passenger';
import type { Passenger } from '../../../entities/passenger';
import { initiatePayment } from '../../../entities/order';
import { homePath } from '../../../shared/routes';
import { priceLabel } from '../../../shared/lib/price-label';
import { Button, ButtonLink } from '../../../shared/ui/button';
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

export function PassengerDetailsSection({
    passengers,
    children,
}: {
    passengers?: readonly Passenger[];
    children?: ReactNode;
}): ReactElement {
    return (
        <ReviewSection title="Данные пассажиров">
            {passengers?.map((passenger, index) => (
                <PassengerCard key={index + 1} passenger={passenger} number={index + 1} />
            ))}
            {children}
        </ReviewSection>
    );
}

export function ReviewPassengers({
    passengers,
    total,
    paymentDisabled,
    showPaymentHint,
    orderStatus,
    orderId,
    checkoutKey,
}: {
    passengers: readonly Passenger[];
    total: number;
    paymentDisabled: boolean;
    showPaymentHint: boolean;
    orderStatus?: string;
    orderId?: number;
    checkoutKey?: string;
}): ReactElement {
    const [paymentState, setPaymentState] = useState<'idle' | 'starting' | 'error'>('idle');
    const hintId = useId();

    async function startPayment(): Promise<void> {
        if (!orderId || !checkoutKey) return;
        setPaymentState('starting');
        const controller = new AbortController();
        try {
            const { paymentUrl } = await initiatePayment(orderId, checkoutKey, controller.signal);
            window.location.assign(paymentUrl);
        } catch {
            if (!controller.signal.aborted) setPaymentState('error');
        }
    }

    return (
        <aside className={styles.passengers} aria-label="Данные пассажиров и оплата">
            <PassengerDetailsSection passengers={passengers} />
            <div className={styles.payment}>
                <div className={styles.row}>
                    <span>Итого</span>
                    <strong>{priceLabel(total)}</strong>
                </div>
                {paymentState === 'error' && (
                    <p className={styles.muted} role="alert">
                        Не удалось начать оплату. Попробуйте ещё раз.
                    </p>
                )}
                <div className={styles.paymentAction}>
                    {orderStatus === 'CONFIRMED' ? (
                        <ButtonLink className={styles.paymentButton} to={homePath}>
                            Оплатить
                        </ButtonLink>
                    ) : (
                        <Button
                            className={styles.paymentButton}
                            disabled={paymentDisabled || paymentState === 'starting'}
                            aria-describedby={showPaymentHint ? hintId : undefined}
                            onClick={() => void startPayment()}
                        >
                            {paymentState === 'starting'
                                ? 'Переходим к оплате…'
                                : 'Перейти к оплате'}
                        </Button>
                    )}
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
