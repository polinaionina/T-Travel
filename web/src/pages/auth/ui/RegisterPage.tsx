import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';

import { AuthError, register } from '../../../shared/auth/auth-api';
import { mockAuthEnabled } from '../../../shared/auth/auth-store';
import { homePath, loginPath } from '../../../shared/routes';
import { TextField } from '../../../shared/ui/text-field';
import { initializeProfileName } from '../../profile';
import { registerSchema } from '../model/auth-schemas';
import { AuthForm } from './AuthForm';
import styles from './AuthForm.module.css';

type RegistrationField = keyof z.infer<typeof registerSchema>;

export function RegisterPage(): ReactElement {
    const navigate = useNavigate();
    const [errors, setErrors] = useState<Partial<Record<RegistrationField, string[]>>>({});
    const [registrationError, setRegistrationError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    function clearError(field: RegistrationField): void {
        setErrors((previous) => ({
            ...previous,
            [field]: undefined,
            ...(field === 'password' ? { passwordConfirmation: undefined } : {}),
        }));
        setRegistrationError('');
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        setRegistrationError('');
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        const result = registerSchema.safeParse(fields);

        if (!result.success) {
            setErrors(z.flattenError(result.error).fieldErrors);
            return;
        }

        setErrors({});
        if (mockAuthEnabled) {
            setRegistrationError('Регистрация доступна при подключении к серверу');
            return;
        }

        const { fullName, email, password } = result.data;
        setIsSubmitting(true);
        try {
            const account = await register({ name: fullName, email, password });
            initializeProfileName(account.userId, account.fullName);
            void navigate(homePath, { replace: true });
        } catch (error) {
            if (error instanceof AuthError && error.status === 409) {
                setErrors({ email: ['Аккаунт с такой почтой уже существует'] });
            } else {
                setRegistrationError('Не удалось зарегистрироваться. Попробуйте ещё раз');
            }
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <AuthForm
            title="Регистрация"
            description="Создайте аккаунт, чтобы планировать путешествия и управлять своими поездками"
            submitLabel={isSubmitting ? 'Регистрируем…' : 'Зарегистрироваться'}
            isSubmitting={isSubmitting}
            alternative={
                <>
                    Уже есть аккаунт?
                    <Link to={loginPath}>Войти</Link>
                </>
            }
            onSubmit={handleSubmit}
        >
            <div className={`${styles.fields} ${styles.registrationFields}`}>
                <TextField
                    label="Фамилия и имя"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    placeholder="Введите фамилию и имя"
                    error={errors.fullName?.[0]}
                    onChange={() => clearError('fullName')}
                    required
                />
                <TextField
                    label="Электронная почта"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="example@mail.ru"
                    error={errors.email?.[0]}
                    onChange={() => clearError('email')}
                    required
                />
                <TextField
                    label="Пароль"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Придумайте пароль"
                    error={errors.password?.[0]}
                    onChange={() => clearError('password')}
                    required
                />
                <TextField
                    label="Повторите пароль"
                    name="passwordConfirmation"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Введите пароль ещё раз"
                    error={errors.passwordConfirmation?.[0] ?? registrationError}
                    onChange={() => clearError('passwordConfirmation')}
                    required
                />
            </div>
        </AuthForm>
    );
}
