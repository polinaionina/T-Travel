import type { ReactElement, ReactNode } from 'react';

import styles from './ReviewRouteCard.module.css';

export function ReviewRouteCard({
    returnLeg,
    logo,
    cost,
    children,
    details,
}: {
    returnLeg: boolean;
    logo?: string;
    cost: ReactNode;
    children: ReactNode;
    details?: ReactNode;
}): ReactElement {
    return (
        <section className={styles.group}>
            <h4 className={styles.direction}>{returnLeg ? 'Обратно' : 'Туда'}</h4>
            <div className={styles.ticket}>
                {(logo || cost) && (
                    <header className={styles.header}>
                        {logo && (
                            <img className={styles.logo} src={logo} alt="" width={34} height={34} />
                        )}
                        {cost && <div className={styles.cost}>{cost}</div>}
                    </header>
                )}
                {children}
                {details && <div className={styles.fare}>{details}</div>}
            </div>
        </section>
    );
}
