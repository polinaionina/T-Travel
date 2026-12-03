import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { Link, useNavigate } from 'react-router';

import { loginPath } from '../../../shared/routes';
import { TextField } from '../../../shared/ui/text-field';
import { AuthForm } from './AuthForm';
import styles from './AuthForm.module.css';

export function RegisterPage(): ReactElement {
    const navigate = useNavigate();
    const [passwordMismatch, setPasswordMismatch] = useState(false);

    function clearPasswordError(): void {
        setPasswordMismatch(false);
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);

        if (fields.get('password') !== fields.get('passwordConfirmation')) {
            setPasswordMismatch(true);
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
                    required
                />
                <TextField
                    label="Электронная почта"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="example@mail.ru"
                    required
                />
                <TextField
                    label="Пароль"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Придумайте пароль"
                    onChange={clearPasswordError}
                    required
                />
                <TextField
                    label="Повторите пароль"
                    name="passwordConfirmation"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Введите пароль ещё раз"
                    error={passwordMismatch ? 'Пароли не совпадают' : undefined}
                    onChange={clearPasswordError}
                    required
                />
            </div>
        </AuthForm>
    );
}
