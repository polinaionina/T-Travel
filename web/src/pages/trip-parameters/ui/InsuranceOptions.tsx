import type { ReactElement } from 'react';

import { priceLabel } from '../../../shared/lib/price-label';
import { OptionSelect } from '../../../shared/ui/option-select/OptionSelect';
import check from '../assets/offers/insurance-check.svg?no-inline';
import { insuranceActivities, insuranceCatalog } from '../model/insurance-catalog';
import type { InsuranceCatalog } from '../model/insurance-catalog';
import type { InsuranceOffer } from '../model/insurance-offers';
import { insuranceAmounts, tripDateLabel } from '../model/offer-options';
import { useInsuranceOptionPrices } from '../model/useInsuranceOptionPrices';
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
    activityCode,
    extras,
    onCoverage,
    onActivity,
    onToggle,
}: {
    catalog: InsuranceCatalog;
    offers: readonly InsuranceOffer[];
    selected?: InsuranceOffer;
    activityCode: string;
    extras: readonly string[];
    onCoverage: (id: string) => void;
    onActivity: (id: string) => void;
    onToggle: (id: string) => void;
}): ReactElement {
    const multiplePrograms = new Set(offers.map(({ program }) => program)).size > 1;
    const options = offers.map(({ coverageKey, coverage, program }) => ({
        id: coverageKey,
        label: multiplePrograms ? `${coverage} · ${program}` : coverage,
    }));
    const activity = catalog.activities.find(({ id }) => id === activityCode);
    const activities = catalog.activities.map(({ title }) => title);
    const optionPrices = useInsuranceOptionPrices(
        selected,
        activityCode,
        catalog.options.map(({ id }) => id),
    );

    return (
        <>
            <section className={styles.insuranceCard}>
                <h2>Параметры страховки</h2>
                <div className={styles.insuranceSelects}>
                    {options.length > 0 && (
                        <OptionSelect
                            label="Страховая сумма"
                            value={
                                options.find(({ id }) => id === selected?.coverageKey)?.label ?? ''
                            }
                            options={options.map(({ label }) => label)}
                            onChange={(value) => {
                                const option = options.find(({ label }) => label === value);
                                if (option) onCoverage(option.id);
                            }}
                        />
                    )}
                    <OptionSelect
                        label="Тип отдыха"
                        value={activity?.title ?? ''}
                        options={activities}
                        onChange={(title) => {
                            const option = catalog.activities.find((item) => item.title === title);
                            if (option) onActivity(option.id);
                        }}
                    />
                </div>
                {activity?.description && (
                    <p className={styles.insuranceDescription}>{activity.description}</p>
                )}
                {selected && (
                    <div>
                        <h3>Страховое покрытие</h3>
                        <p className={styles.insuranceDescription}>{selected.program}</p>
                        {selected.risks.length > 0 && (
                            <p className={styles.insuranceDescription}>
                                {selected.risks.join(', ')}
                            </p>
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
                )}
            </section>
            {catalog.options.length > 0 && (
                <InsuranceAddOns
                    options={catalog.options}
                    extras={extras}
                    onToggle={onToggle}
                    prices={optionPrices.prices}
                    loadingPrices={optionPrices.loading}
                />
            )}
        </>
    );
}

function InsuranceAddOns({
    options,
    extras,
    onToggle,
    prices,
    loadingPrices,
}: {
    options: InsuranceCatalog['options'];
    extras: readonly string[];
    onToggle: (id: string) => void;
    prices?: Readonly<Record<string, number>>;
    loadingPrices?: boolean;
}): ReactElement {
    return (
        <section className={styles.insuranceCard}>
            <h2>Дополнительные опции</h2>
            <div className={styles.extras}>
                {options.map((option) => {
                    const price = option.price ?? prices?.[option.id];
                    return (
                        <label className={styles.extra} key={option.id}>
                            <input
                                type="checkbox"
                                checked={extras.includes(option.id)}
                                onChange={() => onToggle(option.id)}
                            />
                            <span className={styles.checkbox} aria-hidden="true">
                                <img src={check} alt="" width={14} height={14} />
                            </span>
                            <strong>{option.title}</strong>
                            <span className={styles.extraPrice}>
                                {price !== undefined ? (
                                    `+${priceLabel(price)}`
                                ) : (
                                    <>
                                        <span aria-hidden="true">{loadingPrices ? '…' : '—'}</span>
                                        <span className={styles.visuallyHidden}>
                                            {loadingPrices
                                                ? 'Рассчитываем доплату'
                                                : 'Доплата недоступна'}
                                        </span>
                                    </>
                                )}
                            </span>
                            <span className={`${styles.extraDescription} ${styles.muted}`}>
                                {option.description}
                            </span>
                        </label>
                    );
                })}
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
