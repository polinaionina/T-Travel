import type { ReactElement } from 'react';

import photo from '../assets/istanbul.jpg';
import pin from '../assets/pin.svg?no-inline';
import sun from '../assets/sun.svg?no-inline';
import styles from './TripParametersPage.module.css';

export function DestinationCard(): ReactElement {
    return (
        <aside className={styles.destination} aria-labelledby="destination-title">
            <div className={styles.photo}>
                <img
                    src={photo}
                    alt="Катер на Босфоре на фоне Стамбула"
                    width={1024}
                    height={1024}
                />
                <span className={styles.country}>
                    <img src={pin} width={14} height={14} alt="" />
                    Турция
                </span>
            </div>
            <div>
                <h2 id="destination-title" className={styles.destinationTitle}>
                    Стамбул ждёт
                </h2>
                <p className={styles.note}>
                    Прогулки вдоль Босфора, пряный кофе и город на стыке двух континентов
                </p>
            </div>
            <p className={styles.weather}>
                <img src={sun} width={20} height={20} alt="" />
                <strong>+16 °C</strong>
                <span>В среднем в ноябре</span>
            </p>
        </aside>
    );
}
