import type { ReactElement } from 'react';

import { createTripPath } from '../../../shared/routes';
import { ButtonLink } from '../../../shared/ui/button';
import emptyTripsIllustration from '../assets/empty-trips.svg?no-inline';
import styles from './MyTripsPage.module.css';

export function MyTripsPage(): ReactElement {
    return (
        <div className={styles.page}>
            <h1 className={styles.title}>Мои поездки</h1>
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
                            Здесь пока нет поездок
                        </h2>
                        <p className={styles.description}>
                            Самое время запланировать своё путешествие.
                            <br />
                            Создайте первую поездку, а мы поможем организовать всё в одном месте
                        </p>
                    </div>
                    <ButtonLink className={styles.createTripLink} to={createTripPath}>
                        Создать поездку
                    </ButtonLink>
                </div>
            </section>
        </div>
    );
}
