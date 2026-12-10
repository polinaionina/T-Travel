package ru.ttravel.suppliers.hotel.service;

/**
 * Сигнал об откате транзакции резервирования номера.
 * <p>
 * Бросается, когда на часть ночей не хватило мест. Благодаря {@code RuntimeException}
 * транзакция {@link HotelReserveTx#reserve} откатывается, а вызывающий сервис
 * ({@link HotelService#reserve}) возвращает {@code OFFER_UNAVAILABLE}.
 */
public class HotelReserveRollbackException extends RuntimeException {
}
