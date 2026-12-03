import type { FormEvent, ReactElement } from 'react';
import { Link, useNavigate } from 'react-router';

import { homePath, registerPath } from '../../../shared/routes';
import { TextField } from '../../../shared/ui/text-field';
import { AuthForm } from './AuthForm';
import styles from './AuthForm.module.css';

export function LoginPage(): ReactElement {
    const navigate = useNavigate();

    function handleSubmit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        void navigate(homePath, { replace: true });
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
            submitLabel="Войти"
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
                    required
                />
                <TextField
                    label="Пароль"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Введите пароль"
                    required
                />
            </div>
            <button type="button" className={styles.recovery} disabled>
                Забыли пароль?
            </button>
        </AuthForm>
    );
}
