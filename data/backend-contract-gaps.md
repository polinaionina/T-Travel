# T-Travel. Что сделать на бэкенде

## P0. Починить подтверждение заказа

- [x] После подтверждения услуги переходить к следующей. Сейчас сервер подтверждает перелёт, снова пытается подтвердить его и не доходит до отеля. В `BookingService.startNextConfirmation()` нужно пропускать услуги в `CONFIRMED`.
- [x] Если все услуги подтверждены, ставить заказу `PAYMENT_PENDING`. Если поставщик отказал, ставить `ACTION_REQUIRED` и возвращать тип, ID и причину отказа в `actionRequiredFor`, `actionRequiredComponentId` и `failureReason`.
- [x] Для `POST /orders/{id}/submit` всегда возвращать `202` и `{ order, firstAttempt }`. Повторный запрос во время подтверждения возвращает `firstAttempt: null` и продолжает существующую операцию.
- [x] В `POST /orders` брать владельца из токена и сделать тело необязательным. На переходный период принимать старые запросы с `userId`. Для нового черновика также принимать маршрут и даты. Одинаковый `Idempotency-Key` у одного владельца должен возвращать тот же черновик.
- [x] Возвращать `code` и `message` при ошибках. Неверные данные — `400 VALIDATION_ERROR`, запрещённый переход — `409 INVALID_STATUS_TRANSITION`, недоступный тариф — `409 OFFER_UNAVAILABLE`, сбой поставщика — `503 SUPPLIER_UNAVAILABLE`.

[Код подтверждения](../app/orchestrator/src/main/java/ru/ttravel/orchestrator/booking/BookingService.java) · [Ручки заказа](../app/orchestrator/src/main/java/ru/ttravel/orchestrator/api/controller/OrderController.java)

## P0. Бронировать поездки туда и обратно и несколько мест

- [x] Сейчас при выборе второго рейса первый заменяется. Добавить в `PUT /orders/{id}/components/{type}` возможность передать оба направления одним запросом для `FLIGHT` и `TRANSFER`. Для поездки в одну сторону оставить поддержку старого запроса с `offerId`.
- [x] Для перелёта резервировать указанное число мест **на каждом рейсе**. Для трансфера проверять, что все пассажиры помещаются в машину в каждом направлении.
- [x] В ответе сохранять общий статус и цену услуги, а в `items` отдавать ID, направление, тариф, число пассажиров, статус и цену каждого участка. Если второе направление не удалось забронировать, снять резерв первого, созданный в той же попытке, и вернуть статус отмены.

Пример для двух пассажиров. `OUTBOUND` — рейс туда, `RETURN` — рейс обратно. `offerId` — ID тарифа.

```json
{
  "items": [
    { "direction": "OUTBOUND", "offerId": "123", "passengers": 2 },
    { "direction": "RETURN", "offerId": "456", "passengers": 2 }
  ]
}
```

[Выбор услуги](../app/orchestrator/src/main/java/ru/ttravel/orchestrator/order/ComponentSelectionService.java) · [Резервирование мест](../app/suppliers/src/main/java/ru/ttravel/suppliers/airline/service/AirlineReserveTx.java)

## P0. Сохранять пассажиров

- [x] Сейчас `PUT /orders/{id}/passengers` отвечает `204`, но ничего не сохраняет. Сохранять пассажиров в заказе и заменять список при повторной отправке. Добавить гражданство `citizenship`, срок действия документа `documentExpiry` и контакты заказа `contacts: { email, phone }`.
- [x] Добавить `GET /orders/{id}/passengers`. Возвращать владельцу `{ passengers, contacts }`. До заполнения отдавать пустой список и `contacts: null`. Проверять владельца и при чтении, и при записи.
- [x] Для ошибок формы возвращать сообщение и путь к полю, например `passengers[0].documentNumber`.

[DTO пассажира](../app/contracts/src/main/java/ru/ttravel/contracts/booking/PassengerDto.java)

## P1. Передавать фото, звёзды и оценки

- [x] В `offer` отеля и трансфера добавить `image`. Передавать полный URL фотографии или `null`, если фото нет.
- [x] Передавать оценку гостей от 0 до 5 в `guestRating`, количество отзывов в `reviewCount`. Если данных нет, вернуть `null`. Если отзывов точно нет, вернуть `0`.
- [x] У отелей добавить `stars` для звёздности. Старое поле `rating` пока оставить со звёздностью для совместимости.

[DTO отеля](../app/contracts/src/main/java/ru/ttravel/contracts/offer/HotelOffer.java)

## P1. Добавить чтение и редактирование профиля

- [x] Добавить `GET /auth/profile` и `PATCH /auth/profile`. Определять пользователя по токену. Обе ручки возвращают актуальный профиль.
- [x] Хранить имя `givenName`, фамилию `surname`, дату рождения `birthDate` и пол `gender`. Имя и фамилия обязательны. Дату передавать как `YYYY-MM-DD`, пол — `female` или `male`. Передача `null` очищает дату или пол. Пропущенные поля при сохранении не трогать.
- [x] Добавить `contactEmail`, `phone`. Контактный email по умолчанию брать из регистрации. Адрес входа хранить отдельно.
- [x] Для старых аккаунтов брать имя и фамилию из сохранённого имени в порядке «Фамилия Имя». Если сохранено одно слово, показать его как имя, а фамилию заполнить при первом сохранении. Ошибки возвращать с указанием поля.

[Текущие ручки авторизации](../app/auth/src/main/java/ru/ttravel/auth/controller/AuthController.java)

## P1. Добавить типы отдыха и допопции страховки

- [x] Добавить `GET /insurance/catalog`. Возвращать из базы типы отдыха `activities: [{ id, title }]` и допопции `options: [{ id, title, description }]`. В `id` передавать реальные коды, например `CALM`, `ACTIVE` и `ACCIDENT`.
- [x] В `GET /offers?type=INSURANCE` принимать `activityCode` и повторяемый параметр `optionCodes`. По умолчанию возвращать спокойный отдых без допопций. Для недоступных кодов возвращать `400 VALIDATION_ERROR`.
- [x] Пересчитывать цену по датам, пассажирам, покрытию, типу отдыха и допопциям. Вернуть цену, `offerId`, `activityCode`, `optionCodes` и `insuredPassengers`. Бронирование по этому `offerId` должно сохранить выбранные опции и покрыть заявленных пассажиров.

[Текущий поиск страховки](../app/suppliers/src/main/java/ru/ttravel/suppliers/insurance/service/InsuranceService.java)

## P1. Доработать детали заказа, удаление услуг и оплату

- [x] В `OrderDto` отдавать `title`, `destination`, `dateFrom` и `dateTo` даже для черновика. Сохранять в заказе данные выбранных предложений, чтобы детали можно было открыть из «Моих поездок».
- [x] Добавить `DELETE /orders/{id}/components/{componentId}` для удаления страховки или трансфера. Снять резерв, пересчитать итог и вернуть обновлённый заказ. Повторный запрос не должен отменять резерв второй раз.
- [x] Добавить `POST /orders/{id}/payment` с `Idempotency-Key`. Для заказа в `PAYMENT_PENDING` возвращать `{ paymentId, paymentUrl, status }`. После ответа платёжного сервиса обновлять статус заказа. Автоматическую оплату оставить для режима имитации.

[API заказов](endpoints.md) · [Текущая оплата](../app/orchestrator/src/main/java/ru/ttravel/orchestrator/payment/PaymentService.java)

## P2. Привязать предложения к городу и расписанию

- [x] В `GET /cities` вернуть аэропорты города в `airports: [{ code, name }]`. При поиске отелей учитывать `passengers` и исключать номера с недостаточной вместимостью.
- [x] При поиске трансфера принимать числовой `city` и отбирать предложения по нему. Возвращать `cityId`, адрес отправления и адрес назначения. Если известны конкретный аэропорт или отель, передавать их ID.
- [x] Передавать дату трансфера в `departureDate`. Время подачи `departureDateTime` со смещением часового пояса указывать, когда оно действительно назначено. Если известны прибытие или длительность, возвращать `arrivalDateTime` или `durationMinutes`.

[Справочник городов](../app/reference/src/main/java/ru/ttravel/reference/api/CityController.java) · [Поиск трансфера](../app/suppliers/src/main/java/ru/ttravel/suppliers/transfer/service/TransferService.java)

## Известные ограничения

- `PATCH /auth/profile`: передача `null` для `birthDate`/`gender` не очищает поля. Java record не различает отсутствующее поле и явный `null`. Для точной PATCH-семантики понадобится `Optional`/`Map`.
- `fromPointId`/`toPointId` в трансфере пока не заполняются: в модели маршрута нет типа/ID точки, есть только строковые адреса и `cityId`.
- Оплата — заглушка: возвращает `paymentUrl` на симулятор и сразу переводит заказ в `CONFIRMED`.
