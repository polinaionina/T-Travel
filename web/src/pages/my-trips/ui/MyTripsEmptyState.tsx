import type { ReactElement } from 'react';

import { createTripPath, loginPath } from '../../../shared/routes';
import { ButtonLink } from '../../../shared/ui/button';
import emptyTripsIllustration from '../assets/empty-trips.svg?no-inline';
import styles from './MyTripsPage.module.css';

export function MyTripsEmptyState({ guest = false }: { guest?: boolean }): ReactElement {
    return (
        <section className={styles.emptyState} aria-labelledby="empty-trips-title">
            <div className={styles.illustrationFrame}>
                <img
                    className={styles.illustration}
                    src={emptyTripsIllustration}
                    alt=""
                    width={249}
                    height={204}
                />
            </div>
            <div className={styles.emptyContent}>
                <div>
                    <h2 className={styles.emptyTitle} id="empty-trips-title">
                        {guest ? 'Войдите, чтобы увидеть свои поездки' : 'Здесь пока нет поездок'}
                    </h2>
                    <p className={styles.description}>
                        {guest ? (
                            'После входа вы сможете создать поездку и следить за своими заказами'
                        ) : (
                            <>
                                Самое время запланировать своё путешествие.
                                <br />
                                Создайте первую поездку, а мы поможем организовать всё в одном месте
                            </>
                        )}
                    </p>
                </div>
                <ButtonLink
                    className={styles.createTripLink}
                    to={guest ? loginPath : createTripPath}
                >
                    {guest ? 'Войти' : 'Создать поездку'}
                </ButtonLink>
            </div>
        </section>
    );
}
