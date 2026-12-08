import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';

import { loginPath } from '../../../shared/routes';
import { TextField } from '../../../shared/ui/text-field';
import { registerSchema } from '../model/auth-schemas';
import { AuthForm } from './AuthForm';
import styles from './AuthForm.module.css';

type RegistrationField = keyof z.infer<typeof registerSchema>;

export function RegisterPage(): ReactElement {
    const navigate = useNavigate();
    const [errors, setErrors] = useState<Partial<Record<RegistrationField, string[]>>>({});

    function clearError(field: RegistrationField): void {
        setErrors((previous) => ({
            ...previous,
            [field]: undefined,
            ...(field === 'password' ? { passwordConfirmation: undefined } : {}),
        }));
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        const result = registerSchema.safeParse(fields);

        if (!result.success) {
            setErrors(z.flattenError(result.error).fieldErrors);
            return;
        }

        void navigate(loginPath, { replace: true });
    }

    return (
        <AuthForm
            title="Регистрация"
            description="Создайте аккаунт, чтобы планировать путешествия и управлять своими поездками"
            submitLabel="Зарегистрироваться"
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
                    error={errors.passwordConfirmation?.[0]}
                    onChange={() => clearError('passwordConfirmation')}
                    required
                />
            </div>
        </AuthForm>
    );
}
