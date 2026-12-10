import { useId, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';

import styles from './OrderReview.module.css';

export function ReviewSection({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}): ReactElement {
    const id = useId();
    const [expanded, setExpanded] = useState(false);

    return (
        <section className={styles.reviewSection}>
            <h2 className={styles.sectionHeading}>
                <button
                    type="button"
                    className={styles.sectionToggle}
                    aria-expanded={expanded}
                    aria-controls={id}
                    onClick={() => setExpanded((current) => !current)}
                >
                    {title}
                    <span className={styles.sectionAction} aria-hidden="true">
                        {expanded ? 'Свернуть' : 'Развернуть'}
                    </span>
                </button>
            </h2>
            <div className={styles.sectionBody} id={id} hidden={!expanded}>
                {children}
            </div>
        </section>
    );
}
