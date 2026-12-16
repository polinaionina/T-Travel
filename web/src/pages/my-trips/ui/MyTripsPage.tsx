import type { ReactElement } from 'react';

import { createTripPath } from '../../../shared/routes';
import { Button, ButtonLink } from '../../../shared/ui/button';
import { LoadingMessage } from '../../../shared/ui/LoadingMessage';
import { useTrips } from '../model/useTrips';
import { MyTripsEmptyState } from './MyTripsEmptyState';
import { MyTripsList } from './MyTripsList';
import styles from './MyTripsPage.module.css';

export function MyTripsPage({ userId }: { userId?: string }): ReactElement {
    if (userId) return <SignedInTrips key={userId} userId={userId} />;

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <h1>Мои поездки</h1>
            </div>
            <MyTripsEmptyState guest />
        </div>
    );
}

function SignedInTrips({ userId }: { userId: string }): ReactElement {
    const { state, retry } = useTrips(userId);
    const orders = state.status === 'ready' ? state.orders : null;
    const hasTrips = orders !== null && orders.length > 0;
    const showCreateInHeader = orders?.length !== 0;

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <h1>Мои поездки</h1>
                {showCreateInHeader && (
                    <ButtonLink className={styles.createTripLink} to={createTripPath}>
                        Создать поездку
                    </ButtonLink>
                )}
            </div>
            {state.status === 'loading' && (
                <LoadingMessage className={styles.feedbackText}>Загружаем поездки…</LoadingMessage>
            )}
            {state.status === 'error' && (
                <div className={styles.errorState}>
                    <p className={styles.feedbackText} role="alert">
                        Не удалось загрузить поездки
                    </p>
                    <Button variant="secondary" onClick={retry}>
                        Повторить
                    </Button>
                </div>
            )}
            {orders?.length === 0 && <MyTripsEmptyState />}
            {hasTrips && <MyTripsList orders={orders} />}
        </div>
    );
}
