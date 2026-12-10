import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';

import { homePath, registerPath } from '../../../shared/routes';
import { TextField } from '../../../shared/ui/text-field';
import { loginResponseSchema, loginSchema } from '../model/auth-schemas';
import { useAuthStore } from '../model/auth-store';
import { AuthForm } from './AuthForm';
import styles from './AuthForm.module.css';

export function LoginPage({ mockEnabled }: { mockEnabled: boolean }): ReactElement {
    const navigate = useNavigate();
    const signIn = useAuthStore((state) => state.signIn);
    const [errors, setErrors] = useState<
        Partial<Record<keyof z.infer<typeof loginSchema>, string[]>>
    >({});
    const [signInError, setSignInError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    function clearError(field: keyof z.infer<typeof loginSchema>): void {
        setErrors((previous) => ({ ...previous, [field]: undefined }));
        setSignInError('');
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        setSignInError('');
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        const result = loginSchema.safeParse(fields);

        if (!result.success) {
            setErrors(z.flattenError(result.error).fieldErrors);
            return;
        }

        setErrors({});

        if (!mockEnabled) {
            void navigate(homePath, { replace: true });
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch('/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(result.data),
            });

            if (response.status === 401) {
                setSignInError('Неверная почта или пароль');
                return;
            }

            if (!response.ok) throw new Error(`Login failed with HTTP ${response.status}`);

            const { userId, fullName } = loginResponseSchema.parse(await response.json());

            signIn(userId, result.data.email, fullName);
            void navigate(homePath, { replace: true });
        } catch {
            setSignInError('Не удалось войти. Попробуйте ещё раз');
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
                    error={errors.email?.[0]}
                    onChange={() => clearError('email')}
                    required
                />
                <TextField
                    label="Пароль"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Введите пароль"
                    error={errors.password?.[0] ?? signInError}
                    onChange={() => clearError('password')}
                    required
                />
            </div>
            <button type="button" className={styles.recovery} disabled>
                Забыли пароль?
            </button>
        </AuthForm>
    );
}
