import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { Link, useNavigate } from 'react-router';

import { homePath, registerPath } from '../../../shared/routes';
import { TextField } from '../../../shared/ui/text-field';
import { AuthForm } from './AuthForm';
import styles from './AuthForm.module.css';

export function LoginPage({
    onMockSignIn,
}: {
    onMockSignIn?: (userId: string) => void;
}): ReactElement {
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();

        if (!onMockSignIn) {
            void navigate(homePath, { replace: true });
            return;
        }

        const fields = new FormData(event.currentTarget);
        setError('');
        setIsSubmitting(true);

        try {
            const response = await fetch('/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: fields.get('email'),
                    password: fields.get('password'),
                }),
            });

            if (response.status === 401) {
                setError('Неверная почта или пароль');
                return;
            }

            if (!response.ok) throw new Error(`Login failed with HTTP ${response.status}`);

            const { userId } = await response.json();
            if (typeof userId !== 'string' || !userId) throw new Error('Invalid login response');

            onMockSignIn(userId);
            void navigate(homePath, { replace: true });
        } catch {
            setError('Не удалось войти. Попробуйте ещё раз');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <AuthForm
            title="С возвращением!"
            description={
                <>
                    Войдите, чтобы планировать путешествия
                    <br />и управлять своими поездками
                </>
            }
            submitLabel={isSubmitting ? 'Входим…' : 'Войти'}
            isSubmitting={isSubmitting}
            alternative={
                <>
                    Нет аккаунта?
                    <Link to={registerPath}>Зарегистрироваться</Link>
                </>
            }
            onSubmit={handleSubmit}
        >
            <div className={styles.fields}>
                <TextField
                    label="Электронная почта"
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="example@mail.ru"
                    onChange={() => setError('')}
                    required
                />
                <TextField
                    label="Пароль"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Введите пароль"
                    error={error}
                    onChange={() => setError('')}
                    required
                />
            </div>
            <button type="button" className={styles.recovery} disabled>
                Забыли пароль?
            </button>
        </AuthForm>
    );
}
