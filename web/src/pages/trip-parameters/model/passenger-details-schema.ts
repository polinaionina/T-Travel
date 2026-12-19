import { z } from 'zod';

import { internationalPassport } from '../../../entities/passenger';
import type { PassengerDraft } from '../../../entities/passenger';
import { todayIso } from '../../../shared/lib/iso-date';

export const passport = 'Паспорт РФ';
export const birthCertificate = 'Свидетельство о рождении';
export const documentTypes = [passport, internationalPassport, birthCertificate] as const;
export const genders = ['Мужской', 'Женский'] as const;
export const citizenships = ['Россия'] as const;

const documentPatterns = {
    [passport]: /^\d{4} \d{6}$/,
    [internationalPassport]: /^\d{2} \d{7}$/,
    [birthCertificate]: /^[IVX]{1,4}-[А-ЯЁ]{2} \d{6}$/,
};

export const birthCertificateExample = 'IV-АБ 123456';
export const consentMessage = 'Чтобы продолжить, дайте согласие на обработку персональных данных';

const consent = z.literal(true, consentMessage);
function documentDate(message: string): z.ZodType<string, string> {
    return z
        .string()
        .regex(/^\d{2}\.\d{2}\.\d{4}$/, message)
        .transform((value) => value.split('.').reverse().join('-'))
        .pipe(z.iso.date(message).refine((value) => !value.startsWith('0000'), message));
}

const birthDate = documentDate('Введите корректную дату рождения').refine(
    (date) => date <= todayIso(),
    {
        error: 'Дата рождения должна быть не позднее сегодняшнего дня',
    },
);
const expiryDate = documentDate('Введите корректный срок действия документа');
const documentFields = z.object({
    documentType: z.enum(documentTypes, 'Выберите тип документа'),
    documentNumber: z.string().trim(),
});

const passengerSchema = z
    .object({
        surname: z.string().trim().min(1, 'Введите фамилию'),
        givenName: z.string().trim().min(1, 'Введите имя'),
        patronymic: z.string().trim(),
        birthDate,
        gender: z
            .enum(genders, 'Выберите пол')
            .transform((value) => (value === 'Женский' ? ('female' as const) : ('male' as const))),
        citizenship: z.enum(citizenships, 'Выберите гражданство'),
        ...documentFields.shape,
        documentExpiry: z.union([z.literal(''), expiryDate], {
            error: 'Введите корректный срок действия документа',
        }),
        consent,
    })
    .refine(
        ({ documentType, documentNumber }) => documentPatterns[documentType].test(documentNumber),
        {
            path: ['documentNumber'],
            error: 'Введите серию и номер в формате, указанном в поле',
            when: ({ value }) => documentFields.safeParse(value).success,
        },
    )
    .transform(({ consent: _consent, ...passenger }) => passenger);

export const passengerDetailsSchema = z
    .object({
        email: z
            .string()
            .trim()
            .min(1, 'Введите электронную почту')
            .pipe(
                z.email({
                    pattern: z.regexes.html5Email,
                    error: 'Введите корректную электронную почту',
                }),
            ),
        phone: z
            .string()
            .trim()
            .regex(/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/, 'Введите 10 цифр номера телефона после +7'),
        consent,
        passengers: z.array(passengerSchema),
    })
    .transform(({ email, phone, passengers }): PassengerDraft => ({ email, phone, passengers }));
