import type { ComponentProps, ReactElement } from 'react';
import { Link } from 'react-router';
import type { LinkProps } from 'react-router';

import styles from './Button.module.css';

interface ButtonAppearance {
    variant?: 'primary' | 'secondary';
    size?: 'regular' | 'compact';
}

type ButtonProps = ComponentProps<'button'> & ButtonAppearance;
type ButtonLinkProps = LinkProps & ButtonAppearance;

export function Button({
    className,
    variant = 'primary',
    size = 'regular',
    type = 'button',
    ...props
}: ButtonProps): ReactElement {
    return (
        <button
            {...props}
            className={[styles.button, className].filter(Boolean).join(' ')}
            data-variant={variant}
            data-size={size}
            type={type}
        />
    );
}

export function ButtonLink({
    className,
    variant = 'primary',
    size = 'regular',
    ...props
}: ButtonLinkProps): ReactElement {
    return (
        <Link
            {...props}
            className={[styles.button, className].filter(Boolean).join(' ')}
            data-variant={variant}
            data-size={size}
        />
    );
}
