import type { ReactElement } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';

import {
    createTripPath,
    createTripView,
    homePath,
    profileSettingsPath,
    tripViewParam,
} from '../../../shared/routes';
import { Brand } from '../../../shared/ui/brand';
import createTripActiveIcon from '../assets/create-trip-active.svg?no-inline';
import createTripIcon from '../assets/create-trip.svg?no-inline';
import settingsIcon from '../assets/settings.svg?no-inline';
import supportIcon from '../assets/support.svg?no-inline';
import tripsActiveIcon from '../assets/trips-active.svg?no-inline';
import tripsIcon from '../assets/trips.svg?no-inline';
import styles from './Sidebar.module.css';

export function Sidebar(): ReactElement {
    const { pathname } = useLocation();
    const [searchParams] = useSearchParams();
    const isCreatingTrip = searchParams.get(tripViewParam) === createTripView;
    const tripsActive = pathname === homePath && !isCreatingTrip;
    const createTripActive = pathname === homePath && isCreatingTrip;

    return (
        <aside className={styles.sidebar}>
            <div className={styles.top}>
                <Link className={styles.brandLink} to={homePath}>
                    <Brand />
                </Link>

                <nav aria-label="Основная навигация">
                    <ul className={styles.menu}>
                        <li>
                            <Link
                                className={styles.item}
                                to={homePath}
                                aria-current={tripsActive ? 'page' : undefined}
                            >
                                <img
                                    className={styles.icon}
                                    src={tripsActive ? tripsActiveIcon : tripsIcon}
                                    alt=""
                                    width={20}
                                    height={20}
                                />
                                Мои поездки
                            </Link>
                        </li>
                        <li>
                            <Link
                                className={styles.item}
                                to={createTripPath}
                                aria-current={createTripActive ? 'page' : undefined}
                            >
                                <span className={styles.createTripIcon}>
                                    <img
                                        className={styles.icon}
                                        src={
                                            createTripActive ? createTripActiveIcon : createTripIcon
                                        }
                                        alt=""
                                        width={13}
                                        height={13}
                                    />
                                </span>
                                Создать поездку
                            </Link>
                        </li>
                        <li>
                            <Link
                                className={styles.item}
                                to={profileSettingsPath}
                                aria-current={pathname === profileSettingsPath ? 'page' : undefined}
                            >
                                <img
                                    className={styles.icon}
                                    src={settingsIcon}
                                    alt=""
                                    width={20}
                                    height={20}
                                />
                                Настройки
                            </Link>
                        </li>
                    </ul>
                </nav>
            </div>

            <section className={styles.support} aria-labelledby="support-title">
                <img className={styles.icon} src={supportIcon} alt="" width={20} height={20} />
                <h2 id="support-title" className={styles.supportTitle}>
                    Рядом в любой поездке
                </h2>
                <p className={styles.supportDescription}>
                    Поможем с выбором услуг и ответим на вопросы
                </p>
                <span className={styles.supportContact}>Написать в поддержку</span>
            </section>
        </aside>
    );
}
