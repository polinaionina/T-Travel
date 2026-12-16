import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';

import { AuthError, login } from '../../../shared/auth/auth-api';
import { homePath, registerPath } from '../../../shared/routes';
import { TextField } from '../../../shared/ui/text-field';
import { loginSchema } from '../model/auth-schemas';
import { AuthForm } from './AuthForm';
import styles from './AuthForm.module.css';

export function LoginPage(): ReactElement {
    const navigate = useNavigate();
    const location = useLocation();
    const [errors, setErrors] = useState<
        Partial<Record<keyof z.infer<typeof loginSchema>, string[]>>
    >({});
    const [signInError, setSignInError] = useState<string>();
    const logoutError =
        location.state === 'logout-failed' ? 'Не удалось завершить сессию на сервере' : '';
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

        setIsSubmitting(true);

        try {
            await login(result.data);
            void navigate(homePath, { replace: true });
        } catch (error) {
            setSignInError(
                error instanceof AuthError && error.status === 401
                    ? 'Неверная почта или пароль'
                    : 'Не удалось войти. Попробуйте ещё раз',
            );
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
                    error={errors.password?.[0] ?? signInError ?? logoutError}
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
