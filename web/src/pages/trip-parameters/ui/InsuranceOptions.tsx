import type { ReactElement } from 'react';

import { priceLabel } from '../../../shared/lib/price-label';
import { OptionSelect } from '../../../shared/ui/option-select/OptionSelect';
import check from '../assets/offers/insurance-check.svg?no-inline';
import { insuranceActivities, insuranceCatalog } from '../model/insurance-catalog';
import type { InsuranceCatalog } from '../model/insurance-catalog';
import type { InsuranceOffer } from '../model/insurance-offers';
import { insuranceAmounts, tripDateLabel } from '../model/offer-options';
import styles from './TripOffers.module.css';

interface InsuranceProps {
    amount: string;
    activity: string;
    extras: string[];
    onChange: (field: 'coverage' | 'activity', value: string) => void;
    onToggle: (id: string) => void;
}

export function LiveInsuranceOptions({
    catalog,
    offers,
    selected,
    onChange,
}: {
    catalog: InsuranceCatalog;
    offers: readonly InsuranceOffer[];
    selected: InsuranceOffer;
    onChange: (id: string) => void;
}): ReactElement {
    const multiplePrograms = offers.some(({ program }) => program !== selected.program);
    const options = offers.map(({ id, coverage, program }) => ({
        id,
        label: multiplePrograms ? `${coverage} · ${program}` : coverage,
    }));
    const activity = catalog.activities.find(({ id }) => id === 'CALM')?.title ?? '';
    const activities = catalog.activities.map(({ title }) => title);

    return (
        <>
            <section className={styles.insuranceCard}>
                <h2>Параметры страховки</h2>
                <div className={styles.insuranceSelects}>
                    <OptionSelect
                        label="Страховая сумма"
                        value={options.find(({ id }) => id === selected.id)?.label ?? ''}
                        options={options.map(({ label }) => label)}
                        onChange={(value) => {
                            const option = options.find(({ label }) => label === value);
                            if (option) onChange(option.id);
                        }}
                    />
                    <OptionSelect
                        label="Тип отдыха"
                        value={activity}
                        options={activities}
                        disabledOptions={activities.filter((title) => title !== activity)}
                    />
                </div>
                <div>
                    <h3>Страховое покрытие</h3>
                    <p className={styles.insuranceDescription}>{selected.program}</p>
                    {selected.risks.length > 0 && (
                        <p className={styles.insuranceDescription}>{selected.risks.join(', ')}</p>
                    )}
                    <p className={styles.insuranceDescription}>
                        Срок действия{' '}
                        {tripDateLabel({
                            kind: 'round-trip',
                            start: selected.validFrom,
                            end: selected.validUntil,
                        })}
                    </p>
                    {selected.conditions && (
                        <p className={styles.insuranceDescription}>{selected.conditions}</p>
                    )}
                </div>
            </section>
            <InsuranceAddOns options={catalog.options} />
        </>
    );
}

function InsuranceAddOns({
    options,
    extras = [],
    onToggle,
}: {
    options: InsuranceCatalog['options'];
    extras?: readonly string[];
    onToggle?: (id: string) => void;
}): ReactElement {
    return (
        <section className={styles.insuranceCard}>
            <h2>Дополнительные опции</h2>
            {!onToggle && (
                <p className={styles.insuranceDescription}>Допопции пока недоступны для выбора</p>
            )}
            <div className={styles.extras}>
                {options.map((option) => (
                    <label className={styles.extra} key={option.id}>
                        <input
                            type="checkbox"
                            disabled={!onToggle}
                            checked={extras.includes(option.id)}
                            onChange={onToggle && ((): void => onToggle(option.id))}
                        />
                        <span className={styles.checkbox} aria-hidden="true">
                            <img src={check} alt="" width={14} height={14} />
                        </span>
                        <span>
                            <strong>{option.title}</strong>
                            <span className={styles.muted}>{option.description}</span>
                        </span>
                        {onToggle && option.price !== undefined && (
                            <span className={styles.extraPrice}>+{priceLabel(option.price)}</span>
                        )}
                    </label>
                ))}
            </div>
        </section>
    );
}

export function InsuranceOptions({
    amount,
    activity,
    extras,
    onChange,
    onToggle,
}: InsuranceProps): ReactElement {
    return (
        <>
            <section className={styles.insuranceCard}>
                <h2>Параметры страховки</h2>
                <div className={styles.insuranceSelects}>
                    <OptionSelect
                        label="Страховая сумма"
                        value={amount}
                        options={insuranceAmounts}
                        onChange={(value) => onChange('coverage', value)}
                    />
                    <OptionSelect
                        label="Тип отдыха"
                        value={activity}
                        options={insuranceActivities}
                        onChange={(value) => onChange('activity', value)}
                    />
                </div>
                <div>
                    <h3>Страховое покрытие</h3>
                    <p className={styles.insuranceDescription}>
                        Медицинская помощь в поездке, включая амбулаторное лечение, экстренную
                        госпитализацию и лекарства по рецепту
                    </p>
                </div>
            </section>
            <InsuranceAddOns
                options={insuranceCatalog.options}
                extras={extras}
                onToggle={onToggle}
            />
        </>
    );
}
