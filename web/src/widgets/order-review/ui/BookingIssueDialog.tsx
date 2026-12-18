import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';

import { priceLabel } from '../../../shared/lib/price-label';
import { Button } from '../../../shared/ui/button';
import type { BookingPriceIssue } from '../model/booking-issue';
import type { BookingService } from '../model/review';
import styles from './OrderReview.module.css';

const serviceCopy = {
    flight: {
        supplier: 'Поставщик перелётов',
        title: 'Изменились данные о перелёте',
        unavailable: 'Выбранный перелёт больше недоступен',
        alternative: 'другой перелёт',
    },
    hotel: {
        supplier: 'Поставщик отелей',
        title: 'Изменились данные об отеле',
        unavailable: 'Выбранный отель больше недоступен на выбранные даты',
        alternative: 'другой отель',
    },
    transfer: {
        supplier: 'Поставщик трансферов',
        title: 'Изменились данные о трансфере',
        unavailable: 'Выбранный трансфер больше недоступен на выбранные даты',
        alternative: 'другой трансфер',
    },
    insurance: {
        supplier: 'Поставщик страховок',
        title: 'Изменились данные о страховке',
        unavailable: 'Выбранная страховка больше недоступна на выбранные даты',
        alternative: 'другую страховку',
    },
};

type BookingIssueDialogProps =
    | {
          kind?: 'change';
          service: BookingService;
          hotelName?: string;
          price?: BookingPriceIssue;
          message?: string;
          onAccept?: () => void;
          onReplace: () => void;
      }
    | { kind: 'supplier'; service?: BookingService; checking?: boolean; onRetry: () => void };

export function BookingIssueDialog(props: BookingIssueDialogProps): ReactElement {
    const dialog = useRef<HTMLDialogElement>(null);
    const heading = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        const element = dialog.current;
        if (element && !element.open) {
            element.showModal();
            heading.current?.focus();
        }
        return (): void => {
            if (element?.open) element.close();
        };
    }, []);

    function finish(action: () => void): void {
        if (!dialog.current?.open) return;
        dialog.current.close();
        action();
    }

    const supplier = props.kind === 'supplier';
    const copy = props.service ? serviceCopy[props.service] : undefined;
    const title = supplier
        ? props.checking
            ? `${copy?.supplier ?? 'Поставщик'} ещё обрабатывает запрос`
            : `${copy?.supplier ?? 'Поставщик'} временно недоступен`
        : serviceCopy[props.service].title;
    const price = supplier ? undefined : props.price;
    const onAccept = supplier ? undefined : props.onAccept;
    return (
        <dialog
            ref={dialog}
            className={styles.issueDialog}
            role="alertdialog"
            aria-labelledby="booking-issue-title"
            aria-describedby="booking-issue-description"
            onCancel={(event) => event.preventDefault()}
        >
            <h2 ref={heading} id="booking-issue-title" tabIndex={-1}>
                {title}
            </h2>
            <div className={styles.issueDescription} id="booking-issue-description">
                {!supplier && props.message && <p>{props.message.replace(/[.!?]+$/, '')}</p>}
                {supplier ? (
                    <p>{props.checking ? 'Проверьте статус чуть позже' : 'Попробуйте ещё раз'}</p>
                ) : price ? (
                    <>
                        {price.changes.map((change) => (
                            <div
                                className={styles.issuePrices}
                                key={change.direction ?? props.service}
                            >
                                {(props.service === 'flight' || props.service === 'transfer') &&
                                    change.direction && (
                                        <p className={styles.issueDirection}>
                                            {change.direction === 'RETURN' ? 'Обратно' : 'Туда'}
                                        </p>
                                    )}
                                <p className={styles.issuePreviousPrice}>
                                    Прежняя цена — {priceLabel(change.oldPrice / 100)}
                                </p>
                                <p className={styles.issueNewPrice}>
                                    Новая цена — {priceLabel(change.newPrice / 100)}
                                </p>
                            </div>
                        ))}
                        <p className={styles.issueTotal}>
                            Итого за поездку — {priceLabel(price.approval.total / 100)}
                        </p>
                    </>
                ) : (
                    <div className={styles.issuePrices}>
                        <p>
                            {props.service === 'hotel' && props.hotelName
                                ? `Отель «${props.hotelName}» больше недоступен на выбранные даты`
                                : serviceCopy[props.service].unavailable}
                        </p>
                        <p>
                            Выберите {serviceCopy[props.service].alternative}, чтобы продолжить
                            оформление поездки
                        </p>
                    </div>
                )}
            </div>
            <div className={styles.issueActions}>
                {supplier ? (
                    <Button variant="secondary" onClick={() => finish(props.onRetry)}>
                        Повторить
                    </Button>
                ) : (
                    <>
                        {onAccept && (
                            <Button variant="secondary" onClick={() => finish(onAccept)}>
                                Принять новую цену
                            </Button>
                        )}
                        <Button
                            variant={onAccept ? 'primary' : 'secondary'}
                            onClick={() => finish(props.onReplace)}
                        >
                            Выбрать {serviceCopy[props.service].alternative}
                        </Button>
                    </>
                )}
            </div>
        </dialog>
    );
}
