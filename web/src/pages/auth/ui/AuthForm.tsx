import type { FormEventHandler, ReactElement, ReactNode } from 'react';

import { Button } from '../../../shared/ui/button';
import styles from './AuthForm.module.css';

interface AuthFormProps {
    title: string;
    description: ReactNode;
    children: ReactNode;
    submitLabel: string;
    isSubmitting?: boolean;
    alternative: ReactNode;
    onSubmit: FormEventHandler<HTMLFormElement>;
}

export function AuthForm({
    title,
    description,
    children,
    submitLabel,
    isSubmitting,
    alternative,
    onSubmit,
}: AuthFormProps): ReactElement {
    return (
        <form className={styles.card} method="post" onSubmit={onSubmit} noValidate>
            <div className={styles.intro}>
                <h1 className={styles.title}>{title}</h1>
                <p className={styles.description}>{description}</p>
            </div>
            {children}
            <Button className={styles.submit} type="submit" disabled={isSubmitting}>
                {submitLabel}
            </Button>
            <div className={styles.alternative}>{alternative}</div>
        </form>
    );
}
