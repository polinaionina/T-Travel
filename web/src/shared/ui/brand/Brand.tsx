import type { ReactElement } from 'react';

import styles from './Brand.module.css';

export function Brand(): ReactElement {
    return (
        <span className={styles.brand}>
            <span className={styles.mark} aria-hidden="true">
                Т
            </span>
            Т-Путешествия
        </span>
    );
}
