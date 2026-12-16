import { z } from 'zod';

export interface InsuranceCatalog {
    activities: readonly { id: string; title: string; description?: string }[];
    options: readonly { id: string; title: string; description: string; price?: number }[];
}

const catalogItemSchema = z.object({
    id: z.union([z.string().min(1), z.number().int().positive()]),
    code: z.string().min(1).nullish(),
    title: z.string().min(1),
    description: z.string().nullish(),
});
const catalogSchema = z.object({
    activities: z.array(catalogItemSchema),
    options: z.array(catalogItemSchema),
});

// The current supplier exposes database IDs in its catalog, but quotes accept business codes.
const legacyActivityCodes = new Map([
    ['Спокойный отдых', 'CALM'],
    ['Активный отдых', 'ACTIVE'],
    ['Опасные виды спорта', 'DANGEROUS'],
    ['Профессиональный спорт', 'PROFESSIONAL'],
]);
const legacyOptionCodes = new Map([
    ['Несчастный случай', 'ACCIDENT'],
    ['Алкогольное опьянение', 'ALCOHOL'],
    ['Утеря документов', 'DOCUMENTS'],
    ['Юридическая помощь', 'LEGAL'],
]);

function catalogEntries(
    items: z.infer<typeof catalogItemSchema>[],
    legacyCodes: ReadonlyMap<string, string>,
): { id: string; title: string; description: string }[] {
    return items.flatMap(({ id, code, title, description }) => {
        const key = code ?? (typeof id === 'string' ? id : legacyCodes.get(title));
        return key ? [{ id: key, title, description: description ?? '' }] : [];
    });
}

export async function fetchInsuranceCatalog(signal: AbortSignal): Promise<InsuranceCatalog> {
    const response = await fetch('/insurance/catalog', {
        headers: { Accept: 'application/json' },
        signal,
    });
    if (!response.ok) throw new Error(`Insurance catalog failed with HTTP ${response.status}`);

    const catalog = catalogSchema.parse(await response.json());
    return {
        activities: catalogEntries(catalog.activities, legacyActivityCodes),
        options: catalogEntries(catalog.options, legacyOptionCodes),
    };
}

export const insuranceCatalog = {
    activities: [
        { id: 'CALM', title: 'Спокойный отдых' },
        { id: 'ACTIVE', title: 'Активный отдых' },
    ],
    options: [
        {
            id: 'accident',
            title: 'Несчастный случай',
            description:
                'Компенсация при тяжком вреде здоровью или жизни в результате несчастного случая во время поездки',
            price: 122,
        },
        {
            id: 'alcohol',
            title: 'Алкогольное опьянение',
            description:
                'Медицинские расходы, если травма получена в состоянии алкогольного опьянения',
            price: 165,
        },
        {
            id: 'documents',
            title: 'Утеря документов',
            description: 'Расходы на восстановление документов, потерянных в поездке',
            price: 341,
        },
        {
            id: 'legal',
            title: 'Юридическая помощь',
            description: 'Расходы на консультацию юриста во время поездки',
            price: 341,
        },
    ],
} satisfies InsuranceCatalog;

export const insuranceActivities = insuranceCatalog.activities.map(({ title }) => title);
