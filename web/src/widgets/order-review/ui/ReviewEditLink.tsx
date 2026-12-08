import type { ReactElement } from 'react';
import { Link } from 'react-router';

import edit from '../assets/edit.svg?no-inline';
import styles from './OrderReview.module.css';

export function ReviewEditLink({ to, label }: { to: string; label: string }): ReactElement {
    return (
        <Link className={styles.edit} to={to} aria-label={label}>
            <img src={edit} alt="" width={18} height={18} />
        </Link>
    );
}
