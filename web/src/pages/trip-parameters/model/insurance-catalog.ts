export interface InsuranceCatalog {
    activities: readonly { id: string; title: string }[];
    options: readonly { id: string; title: string; description: string; price?: number }[];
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
