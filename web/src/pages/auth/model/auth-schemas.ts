import { z } from 'zod';

const email = z
    .string()
    .trim()
    .min(1, 'Введите электронную почту')
    .max(255, 'Максимум 255 символов')
    .pipe(
        z.email({ pattern: z.regexes.html5Email, error: 'Введите корректную электронную почту' }),
    );

export const loginSchema = z.object({
    email,
    password: z.string().min(1, 'Введите пароль').max(72, 'Максимум 72 символа'),
});

export const registerSchema = loginSchema
    .extend({
        fullName: z
            .string()
            .trim()
            .min(1, 'Введите фамилию и имя')
            .max(255, 'Максимум 255 символов'),
        password: loginSchema.shape.password.min(8, 'Минимум 8 символов'),
        passwordConfirmation: z.string().min(1, 'Повторите пароль'),
    })
    .refine(({ password, passwordConfirmation }) => password === passwordConfirmation, {
        path: ['passwordConfirmation'],
        error: 'Пароли не совпадают',
    });
