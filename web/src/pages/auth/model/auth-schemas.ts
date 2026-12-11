import { z } from 'zod';

const email = z
    .string()
    .trim()
    .min(1, 'Введите электронную почту')
    .pipe(
        z.email({ pattern: z.regexes.html5Email, error: 'Введите корректную электронную почту' }),
    );

export const loginSchema = z.object({
    email,
    password: z.string().min(1, 'Введите пароль'),
});

export const registerSchema = loginSchema
    .extend({
        fullName: z.string().trim().min(1, 'Введите фамилию и имя'),
        passwordConfirmation: z.string().min(1, 'Повторите пароль'),
    })
    .refine(({ password, passwordConfirmation }) => password === passwordConfirmation, {
        path: ['passwordConfirmation'],
        error: 'Пароли не совпадают',
    });

export const loginResponseSchema = z.object({
    userId: z.string().trim().min(1),
    fullName: z.string().trim().min(1).optional(),
});
