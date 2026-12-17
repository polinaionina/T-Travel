import type { ReactElement } from 'react';

import photo from '../assets/sochi.jpg';
import pin from '../assets/pin.svg?no-inline';
import sun from '../assets/sun.svg?no-inline';
import styles from './TripParametersPage.module.css';

const sochiClimate = [
    { month: 'январе', temperature: 6 },
    { month: 'феврале', temperature: 6 },
    { month: 'марте', temperature: 8 },
    { month: 'апреле', temperature: 12 },
    { month: 'мае', temperature: 16 },
    { month: 'июне', temperature: 20 },
    { month: 'июле', temperature: 23 },
    { month: 'августе', temperature: 24 },
    { month: 'сентябре', temperature: 20 },
    { month: 'октябре', temperature: 16 },
    { month: 'ноябре', temperature: 11 },
    { month: 'декабре', temperature: 8 },
];

const sochiMonth = new Intl.DateTimeFormat('en', { month: 'numeric', timeZone: 'Europe/Moscow' });
const temperatureLabel = new Intl.NumberFormat('ru-RU', {
    style: 'unit',
    unit: 'celsius',
    signDisplay: 'exceptZero',
    maximumFractionDigits: 0,
});

export function DestinationCard(): ReactElement {
    const monthNumber = Number(sochiMonth.format(new Date()));
    const { month, temperature } = sochiClimate[monthNumber - 1];

    return (
        <aside className={styles.destination} aria-labelledby="destination-title">
            <div className={styles.photo}>
                <img src={photo} alt="Горы в Красной поляне" width={736} height={981} />
                <span className={styles.country}>
                    <img src={pin} width={14} height={14} alt="" />
                    Россия
                </span>
            </div>
            <div>
                <h2 id="destination-title" className={styles.destinationTitle}>
                    Сочи ждёт
                </h2>
                <p className={styles.note}>
                    Канатная дорога над заснеженными склонами Красной Поляны и горячий чай с видом
                    на вершины
                </p>
            </div>
            <p className={styles.weather}>
                <img src={sun} width={20} height={20} alt="" />
                <strong>{temperatureLabel.format(temperature)}</strong>
                <span>В среднем в {month}</span>
            </p>
        </aside>
    );
}
