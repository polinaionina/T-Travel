import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';

const loadingDelay = 300;

export function LoadingMessage({
    children,
    className,
}: {
    children: string;
    className?: string;
}): ReactElement | null {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setVisible(true), loadingDelay);
        return (): void => clearTimeout(timer);
    }, []);

    return visible ? (
        <p className={className} role="status">
            {children}
        </p>
    ) : null;
}
