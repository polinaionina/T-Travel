import type { ReactElement } from 'react';

import { priceLabel } from '../../../shared/lib/price-label';
import check from '../assets/offers/insurance-check.svg?no-inline';
import { insuranceActivities, insuranceAmounts, insuranceOptions } from '../model/offer-options';
import styles from './TripOffers.module.css';

interface InsuranceProps {
    amount: string;
    activity: string;
    extras: string[];
    onChange: (field: 'coverage' | 'activity', value: string) => void;
    onToggle: (id: string) => void;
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
                    <label>
                        <span>Страховая сумма</span>
                        <select
                            value={amount}
                            onChange={(event) => onChange('coverage', event.target.value)}
                        >
                            {insuranceAmounts.map((value) => (
                                <option key={value}>{value}</option>
                            ))}
                        </select>
                    </label>
                    <label>
                        <span>Тип отдыха</span>
                        <select
                            value={activity}
                            onChange={(event) => onChange('activity', event.target.value)}
                        >
                            {insuranceActivities.map((value) => (
                                <option key={value}>{value}</option>
                            ))}
                        </select>
                    </label>
                </div>
                <div>
                    <h3>Страховое покрытие</h3>
                    <p className={styles.muted}>
                        Медицинская помощь в поездке, включая амбулаторное лечение, экстренную
                        госпитализацию и лекарства по рецепту
                    </p>
                </div>
            </section>
            <section className={styles.insuranceCard}>
                <h2>Дополнительные опции</h2>
                <div className={styles.extras}>
                    {insuranceOptions.map((option) => (
                        <label className={styles.extra} key={option.id}>
                            <input
                                type="checkbox"
                                checked={extras.includes(option.id)}
                                onChange={() => onToggle(option.id)}
                            />
                            <span className={styles.checkbox} aria-hidden="true">
                                <img src={check} alt="" width={14} height={14} />
                            </span>
                            <span>
                                <strong>{option.title}</strong>
                                <span className={styles.muted}>{option.description}</span>
                            </span>
                            <span className={styles.extraPrice}>+{priceLabel(option.price)}</span>
                        </label>
                    ))}
                </div>
            </section>
        </>
    );
}
