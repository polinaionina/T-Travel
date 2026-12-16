# Контракты T-Travel

Документация HTTP-форматов фронтенда и Java-моделей модуля `contracts`. Маршруты, переходы состояний и коды ошибок описаны в [эндпоинтах оркестратора](endpoints.md). Взаимодействие с имитаторами описано в [контрактах поставщиков](suppliers.md).

## Содержание

- [Форматы и соглашения](#форматы-и-соглашения)
- [Предложения](#предложения)
- [Заказы](#заказы)
- [Журнал, обновления и уведомления](#журнал-обновления-и-уведомления)
- [Пассажиры и требования к бронированию](#пассажиры-и-требования-к-бронированию)
- [Регистрация и токены](#регистрация-и-токены)
- [Справочник городов](#справочник-городов)
- [Ошибки HTTP API оркестратора](#ошибки-http-api-оркестратора)

## Форматы и соглашения

### HTTP API оркестратора

- Тела запросов и ответов передаются в JSON.
- Все эндпоинты оркестратора требуют JWT-авторизации: `Authorization: Bearer <accessToken>`.
- `id`, `userId`, `orderId` и `componentId` — `Long`. `offerId` и `externalBookingId` — `String`.
- Денежные значения в заказах, компонентах и операциях бронирования передаются целыми числами в копейках. Пример: `4200000` с `currency: RUB` означает 42 000 ₽.
- Цены предложений в `OfferDto` передаются как `BigDecimal` в основной валюте (рубли с копейками), чтобы совпадать с отображением у поставщиков.
- Календарные даты передаются в формате `YYYY-MM-DD`.
- `userId` не передаётся в теле запроса или query-параметрах — он извлекается из JWT.

### Java DTO

Модели модуля `contracts` объявлены как Java `record` и `enum`. В таблицах «Не задано» означает, что исходники DTO и найденные места его использования не устанавливают обязательность поля. Пометка «при наличии» указывает, когда поле заполняется.

- В моделях Order идентификаторы имеют тип `Long`. В `UserDto` и `CityDto` идентификаторы имеют тип `Long`.
- `Long` используется для денежных значений в копейках.
- `LocalDate` используется для дат без времени.
- `LocalDateTime` используется для локальных дат и времени поездки.
- `OffsetDateTime` используется для дат и времени с учётом часового смещения.
- `List` используется для коллекций.
- `Map<String, String>` используется для дополнительных параметров.
- Статусы и типы операций представлены строками (`String`). Допустимые значения зависят от API и доменной операции.

## Предложения

### HTTP-поиск предложений

`GET /offers` ищет предложения поставщиков для текущего шага и возвращает `200`, `400` или `503`.

#### Запрос поиска

`GET /offers?type=FLIGHT&from=SVX&to=AER&dateFrom=2026-11-02&dateTo=2026-11-09`

| Параметр | Значение |
|---|---|
| `type` | Тип компонента. |
| `from`, `to` | Пункты отправления и назначения для поиска по маршруту. |
| `city` | Город для поиска по месту (для отелей — числовой `cityId` из справочника). |
| `dateFrom`, `dateTo` | Границы периода поиска. Набор обязательных параметров зависит от типа предложения. |
| `passengers` | Количество пассажиров, по умолчанию 1. |

> Для типа `HOTEL` параметр `city` должен содержать числовой идентификатор города (`cityId`), а не IATA-код. В MVP поиск перелётов работает полностью; остальные типы могут иметь ограничения.

#### Ответ поиска

```json
{
  "availableOffers": [
    {
      "type": "FLIGHT",
      "offerId": "fl-2201",
      "price": 42000.50,
      "currency": "RUB",
      "offer": {
        "departureAirport": "SVX",
        "arrivalAirport": "AER",
        "departureDateTime": "2026-11-02T04:30:00",
        "arrivalDateTime": "2026-11-02T06:10:00",
        "airline": "Aeroflot",
        "flightNumber": "SU220",
        "fare": "ECONOMY",
        "baggage": "23 kg",
        "handLuggage": "10 kg",
        "refundConditions": "Возврат со сбором"
      }
    }
  ]
}
```

Каждый элемент описывает одно предложение. Содержимое `offer` зависит от типа. Если подходящих предложений нет, `availableOffers` — пустой массив.

### Java-модели предложений

Используются для представления результатов поиска предложений от поставщиков.

#### OfferResponse

Общий ответ поиска предложений.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `availableOffers` | `List<OfferDto<?>>` | Не задано | Список доступных предложений |

Пустой результат поиска можно представить как `{"availableOffers": []}`.

#### OfferDto

Общая модель предложения.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `type` | `OfferType` | Определяет форму `offer` | Тип предложения |
| `offerId` | `String` | Не задано | Идентификатор предложения у поставщика |
| `price` | `BigDecimal` | Не задано | Стоимость предложения в основной валюте (рубли с копейками) |
| `currency` | `String` | Не задано | Валюта стоимости |
| `offer` | `T` | Не задано | Детали конкретного предложения |

Тип поля `offer` зависит от `type`: `FLIGHT` — `FlightOffer`, `HOTEL` — `HotelOffer`, `INSURANCE` — `InsuranceOffer`, `TRANSFER` — `TransferOffer`.

#### OfferType

Тип предложения принимает одно из следующих значений.

- `FLIGHT` — авиаперелёт
- `HOTEL` — отель
- `INSURANCE` — страхование
- `TRANSFER` — трансфер

#### FlightOffer

Детали авиапредложения.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `departureAirport` | `String` | Не задано | Аэропорт отправления |
| `arrivalAirport` | `String` | Не задано | Аэропорт прибытия |
| `departureDateTime` | `LocalDateTime` | Не задано | Дата и время вылета |
| `arrivalDateTime` | `LocalDateTime` | Не задано | Дата и время прилёта |
| `airline` | `String` | Не задано | Авиакомпания |
| `flightNumber` | `String` | Не задано | Номер рейса |
| `fare` | `String` | Не задано | Тариф |
| `baggage` | `String` | Не задано | Условия провоза багажа |
| `handLuggage` | `String` | Не задано | Условия провоза ручной клади |
| `refundConditions` | `String` | Не задано | Условия возврата |

#### HotelOffer

Детали предложения отеля.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `name` | `String` | Не задано | Название отеля |
| `address` | `String` | Не задано | Адрес отеля |
| `rating` | `Double` | Не задано | Рейтинг отеля |
| `roomType` | `String` | Не задано | Тип номера |
| `capacity` | `Integer` | Не задано | Вместимость номера |
| `checkIn` | `LocalDate` | Не задано | Дата заезда |
| `checkOut` | `LocalDate` | Не задано | Дата выезда |
| `mealPlan` | `String` | Не задано | Тип питания |
| `amenities` | `List<String>` | Не задано | Удобства |
| `cancellationConditions` | `String` | Не задано | Условия отмены |

#### InsuranceOffer

Детали предложения страхования.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `programName` | `String` | Не задано | Название страховой программы |
| `coverageAmount` | `BigDecimal` | Не задано | Размер страхового покрытия |
| `currency` | `String` | Не задано | Валюта страхового покрытия |
| `coveredRisks` | `List<String>` | Не задано | Перечень покрываемых рисков |
| `validFrom` | `LocalDate` | Не задано | Начало срока действия |
| `validUntil` | `LocalDate` | Не задано | Окончание срока действия |
| `insuranceConditions` | `String` | Не задано | Условия страхования |

#### TransferOffer

Детали предложения трансфера.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `transportType` | `String` | Не задано | Тип транспорта |
| `departureAddress` | `String` | Не задано | Адрес отправления |
| `destinationAddress` | `String` | Не задано | Адрес назначения |
| `departureDateTime` | `LocalDateTime` | Не задано | Дата и время отправления |
| `passengerCapacity` | `Integer` | Не задано | Вместимость транспорта |
| `luggage` | `String` | Не задано | Условия перевозки багажа |

## Заказы

### HTTP-формат заказа

При создании заказа `components` — пустой массив, а `actionRequiredFor` и `holdUntil` равны `null`. Ответы на чтение и изменение отдельного заказа используют [`OrderDto`](#orderdto).

#### OrderDto

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `Long` | Не задано | Идентификатор заказа |
| `userId` | `Long` | Не задано | Идентификатор пользователя |
| `status` | `String` | Не задано | Статус заказа |
| `totalPrice` | `Long` | Не задано | Итоговая стоимость в копейках |
| `currency` | `String` | Не задано | Валюта заказа |
| `failureReason` | `String` | При наличии ошибки | Причина ошибки |
| `actionRequiredFor` | `String` | Если требуется действие пользователя | Тип компонента, требующего действия |
| `actionRequiredComponentId` | `Long` | Если требуется действие пользователя | Идентификатор компонента, требующего действия |
| `title` | `String` | Не задано | Название поездки |
| `destination` | `String` | Не задано | Пункт назначения |
| `dateFrom` | `LocalDate` | Не задано | Дата начала поездки |
| `dateTo` | `LocalDate` | Не задано | Дата окончания поездки |
| `holdUntil` | `OffsetDateTime` | При наличии удерживаемой брони | Срок удержания бронирования |
| `createdAt` | `OffsetDateTime` | Не задано | Дата и время создания |
| `updatedAt` | `OffsetDateTime` | Не задано | Дата и время обновления |
| `components` | `List<OrderComponentDto>` | Не задано | Список компонентов заказа |

Пример после выбора перелёта:

```json
{
  "id": 101,
  "userId": 7,
  "status": "DRAFT",
  "totalPrice": 4200000,
  "currency": "RUB",
  "failureReason": null,
  "actionRequiredFor": null,
  "holdUntil": "2026-10-16T07:25:05Z",
  "createdAt": "2026-10-16T07:10:00Z",
  "updatedAt": "2026-10-16T07:10:05Z",
  "components": [
    {
      "id": 1001,
      "type": "FLIGHT",
      "stepNo": 1,
      "status": "RESERVED",
      "price": 4200000,
      "currency": "RUB",
      "offerId": "fl-2201",
      "externalBookingId": "AL-88231",
      "deadlineAt": "2026-10-16T07:25:05Z",
      "offer": {
        "departureAirport": "SVX",
        "arrivalAirport": "AER",
        "departureDateTime": "2026-11-02T04:30:00",
        "arrivalDateTime": "2026-11-02T06:10:00",
        "airline": "Aeroflot",
        "flightNumber": "SU220",
        "fare": "ECONOMY",
        "baggage": "23 kg",
        "handLuggage": "10 kg",
        "refundConditions": "Возврат со сбором"
      },
      "attemptsCount": 1,
      "lastError": null
    }
  ]
}
```

- `components` содержит актуальный компонент каждого выбранного типа.
- `totalPrice` учитывает только актуальные компоненты в статусах `RESERVED` или `CONFIRMED`.
- `stepNo` задаёт последовательность подтверждения. Перелёт — 1, гостиница — 2, страховка — 3, трансфер — 4.
- `offerId` берётся из `provider_offer_id`, `offer` — из `offer_snapshot`. Снимок фиксирует условия на момент выбора.
- `attemptsCount` и `lastError` вычисляются по записям `ComponentAttempt`.
- `actionRequiredFor` содержит тип первого по `stepNo` актуального компонента, который нужно выбрать заново (статус `FAILED` или `CANCELLED`). Если замена не требуется, поле равно `null`.
- `holdUntil` — ближайший `deadlineAt` среди актуальных компонентов в `RESERVED`, либо `null`, если удерживаемых броней нет.

#### OrderComponentDto

Информация об отдельном компоненте заказа.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `Long` | Не задано | Идентификатор компонента |
| `type` | `OfferType` | Не задано | Тип компонента |
| `stepNo` | `Integer` | Не задано | Номер шага |
| `status` | `String` | Не задано | Статус компонента |
| `price` | `Long` | Не задано | Стоимость компонента в копейках |
| `currency` | `String` | Не задано | Валюта |
| `offerId` | `String` | Не задано | Идентификатор исходного предложения |
| `externalBookingId` | `String` | При наличии брони у поставщика | Идентификатор бронирования у поставщика |
| `deadlineAt` | `OffsetDateTime` | При наличии удержания | Срок удержания |
| `offer` | `Object` | Не задано | Детали предложения |
| `attemptsCount` | `Integer` | Не задано | Количество попыток операций |
| `lastError` | `String` | При наличии | Последняя ошибка |
| `items` | `List<ComponentItemDto>` | Не задано | Участки маршрута (например, перелёт туда/обратно) |

#### `ComponentItemDto`

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `Long` | Не задано | Идентификатор участка |
| `direction` | `String` | Не задано | Направление (`OUTBOUND`, `RETURN`) |
| `offerId` | `String` | Не задано | Идентификатор предложения |
| `passengers` | `Integer` | Не задано | Количество пассажиров |
| `status` | `String` | Не задано | Статус участка |
| `price` | `Long` | Не задано | Стоимость участка в копейках |
| `currency` | `String` | Не задано | Валюта |
| `externalBookingId` | `String` | При наличии | Идентификатор брони у поставщика |

#### Список заказов

Нумерация страниц начинается с нуля.

```json
{
  "items": [],
  "page": 0,
  "size": 20,
  "totalElements": 0
}
```

При наличии заказов `items` содержит объекты [`OrderDto`](#orderdto).

#### Статусы и типы

| Сущность | Значения |
|---|---|
| Заказ | [Статусы заказа](endpoints.md#статусы-заказа) |
| Компонент | [Статусы компонента](endpoints.md#статусы-компонента) |
| Тип компонента | `FLIGHT`, `HOTEL`, `INSURANCE`, `TRANSFER` |
| Уведомление | `UNREAD`, `READ` |

> Для подтверждения заказа обязательны `FLIGHT` и `HOTEL`. `INSURANCE` и `TRANSFER` опциональны.

### HTTP-форматы запросов

#### CreateOrderRequest

```json
{
  "userId": 7
}
```

Поле `userId` игнорируется — используется `userId` из JWT.

#### SelectComponentRequest

```json
{
  "offerId": "fl-2201",
  "offer": {
    "departureAirport": "SVX",
    "arrivalAirport": "AER",
    "flightNumber": "SU220"
  }
}
```

Поле `offer` опционально; при наличии сохраняется как снимок предложения.

#### CancelOrderRequest

```json
{
  "reason": "Пользователь отказался от поездки"
}
```

Поле `reason` принимается, но в текущей реализации не сохраняется.

#### SubmitOrderResponse

```json
{
  "order": { ...OrderDto... },
  "firstAttempt": { ...ComponentAttemptDto... }
}
```

## Журнал, обновления и уведомления

### HTTP-форматы событий и уведомлений

#### Событие заказа

`GET /orders/{id}/events` возвращает массив событий по времени.

```json
{
  "id": 42,
  "orderId": 101,
  "componentId": null,
  "eventType": "STATUS_CHANGED",
  "fromStatus": "CONFIRMING",
  "toStatus": "ACTION_REQUIRED",
  "reason": "Гостиница недоступна",
  "payload": null,
  "createdAt": "2026-10-16T07:12:07Z"
}
```

`componentId` равен `null` для события всего заказа. Примеры `eventType` — `ORDER_CREATED`, `COMPONENT_RESERVED`, `COMPONENT_CONFIRMED`, `COMPONENT_CONFIRM_FAILED`, `STATUS_CHANGED`, `ACTION_REQUIRED`, `PRICE_CHANGED`, `COMPENSATION_STARTED`, `ORDER_CANCELLED`.

#### Обновления в реальном времени

Получив `order-event` по SSE, фронтенд обновляет состояние через `GET /orders/{id}`.

#### Попытка обращения к поставщику

Пример элемента массива попыток.

```json
{
  "id": 5,
  "componentId": 1002,
  "operation": "CONFIRM",
  "requestId": "101:1002:CONFIRM",
  "result": "TIMEOUT",
  "error": "Read timed out",
  "startedAt": "2026-10-16T07:12:05Z",
  "finishedAt": "2026-10-16T07:12:07Z"
}
```

`result` может быть `SUCCESS`, `FAILED`, `TIMEOUT` или `null` (если попытка ещё выполняется).

#### Уведомление

Пример элемента массива уведомлений.

```json
{
  "id": 9,
  "userId": 7,
  "orderId": 101,
  "eventId": 42,
  "message": "Гостиница недоступна, выберите замену",
  "status": "UNREAD",
  "createdAt": "2026-10-16T07:12:08Z",
  "readAt": null
}
```

### Java-модели событий, попыток и уведомлений

#### OrderEventDto

Событие в истории заказа.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `Long` | Не задано | Идентификатор события |
| `orderId` | `Long` | Не задано | Идентификатор заказа |
| `componentId` | `Long` | При наличии | Идентификатор компонента |
| `eventType` | `String` | Не задано | Тип события |
| `fromStatus` | `String` | При наличии | Предыдущий статус |
| `toStatus` | `String` | При наличии | Новый статус |
| `reason` | `String` | При наличии | Причина |
| `payload` | `Object` | При наличии | Дополнительные данные |
| `createdAt` | `OffsetDateTime` | Не задано | Дата и время события |

Доменные значения `EventType` — `ORDER_CREATED`, `COMPONENT_RESERVED`, `COMPONENT_RESERVE_FAILED`, `ORDER_SUBMITTED`, `COMPONENT_CONFIRMED`, `COMPONENT_CONFIRM_FAILED`, `PRICE_CHANGED`, `RESERVATION_EXPIRED`, `RETRY`, `ACTION_REQUIRED`, `ORDER_CONFIRMED`, `COMPENSATION_STARTED`, `COMPONENT_CANCELLED`, `ORDER_CANCELLED`, `COMPENSATION_FAILED`, `STATUS_CHANGED`.

#### ComponentAttemptDto

Информация о попытке обращения к поставщику.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `Long` | Не задано | Идентификатор попытки |
| `componentId` | `Long` | Не задано | Идентификатор компонента заказа |
| `operation` | `String` | Не задано | Выполняемая операция |
| `requestId` | `String` | Не задано | Идентификатор запроса |
| `result` | `String` | При завершении | Результат попытки |
| `error` | `String` | При наличии ошибки | Сообщение об ошибке |
| `startedAt` | `OffsetDateTime` | Не задано | Дата и время начала |
| `finishedAt` | `OffsetDateTime` | При завершении | Дата и время завершения |

Доменные значения `AttemptOperation` — `RESERVE`, `CONFIRM`, `CANCEL`, `STATUS`. Значения `AttemptResult` — `SUCCESS`, `FAILED`, `TIMEOUT`.

#### NotificationDto

Уведомление пользователя.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `Long` | Не задано | Идентификатор уведомления |
| `userId` | `Long` | Не задано | Идентификатор пользователя |
| `orderId` | `Long` | Не задано | Идентификатор заказа |
| `eventId` | `Long` | Не задано | Идентификатор события |
| `message` | `String` | Не задано | Текст уведомления |
| `status` | `String` | Не задано | Статус: `UNREAD` или `READ` |
| `createdAt` | `OffsetDateTime` | Не задано | Дата и время создания |
| `readAt` | `OffsetDateTime` | При прочтении | Дата и время прочтения |

## Пассажиры и требования к бронированию

### HTTP-запрос сохранения пассажиров

В [сценарии](userflow.md#2-страницы-и-что-происходит-в-оркестраторе) данные пассажиров вводятся после выбора компонентов. `PUT /orders/{id}/passengers` принимает полный список пассажиров и контакты заказа, сохраняет их в заказе и отвечает `204 No Content`.

```json
{
  "passengers": [
    {
      "firstName": "Алёна",
      "lastName": "Андреева",
      "middleName": "Сергеевна",
      "birthDate": "2001-07-29",
      "citizenship": "RU",
      "documentType": "PASSPORT",
      "documentNumber": "000123456",
      "documentExpiry": "2030-12-31",
      "gender": "FEMALE",
      "comment": null
    }
  ],
  "contacts": {
    "email": "user@example.com",
    "phone": "+79001234567"
  }
}
```

Поле `contacts` опционально. Повторный вызов перезаписывает список пассажиров и контакты.

### Java-модели бронирования

#### PassengerDto

Данные одного пассажира.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `firstName` | `String` | Не задано | Имя |
| `lastName` | `String` | Не задано | Фамилия |
| `middleName` | `String` | При наличии, правило требует согласования | Отчество |
| `birthDate` | `LocalDate` | Не задано | Дата рождения |
| `citizenship` | `String` | Не задано | Код гражданства (например, `RU`) |
| `documentType` | `String` | Не задано | Тип документа |
| `documentNumber` | `String` | Не задано | Номер документа |
| `documentExpiry` | `LocalDate` | Не задано | Срок действия документа |
| `gender` | `PassengerGender` | Не задано | Пол |
| `comment` | `String` | При наличии, правило требует согласования | Дополнительный комментарий |

#### PassengerGender

- `MALE` — мужской
- `FEMALE` — женский
- `OTHER` — другой
- `NOT_SPECIFIED` — не указан

## Регистрация и токены

Контракты используются в сервисе авторизации (`auth`). Для запросов с `@Valid` нарушение ограничений полей приводит к HTTP `400`. Ошибки сервиса выражаются HTTP-статусами. Токены в примерах условные.

### RegisterRequest

Тело `POST /auth/register`. Создаёт пользователя по адресу электронной почты и паролю.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `email` | `String` | Да | Непустой email, до 255 символов |
| `password` | `String` | Да | Непустой пароль, от 8 до 72 символов |
| `name` | `String` | Да | Непустое имя, до 255 символов |
| `phone` | `String` | Нет | Телефон, до 255 символов |

Успех — `201 Created` с [RegisterResponse](#registerresponse). Если email уже зарегистрирован, сервис возвращает `409 Conflict`.

### RegisterResponse

Ответ успешной регистрации с данными пользователя и токенами.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `user` | `UserDto` | Да | Зарегистрированный пользователь |
| `tokens` | `AuthResponse` | Да | Выданные токены |

### LoginRequest

Тело `POST /auth/login`. Проверяет email и пароль.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `email` | `String` | Да | Непустой email |
| `password` | `String` | Да | Непустой пароль |

Успех — `200 OK` с [AuthResponse](#authresponse). Неверные учётные данные приводят к `401 Unauthorized`.

### RefreshRequest

Тело `POST /auth/refresh`. Обменивает действующий refresh-токен на новую пару токенов.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `refreshToken` | `String` | Да | Непустой refresh-токен |

Успех — `200 OK` с [AuthResponse](#authresponse). Неизвестный, просроченный или отозванный токен приводит к `401 Unauthorized`.

### LogoutRequest

Тело `POST /auth/logout`. Отзывает refresh-токен.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `refreshToken` | `String` | Да | Непустой refresh-токен |

Ответ — `204 No Content`, в том числе когда токен не найден.

### AuthResponse

Пара токенов после входа, обновления токенов или регистрации.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `accessToken` | `String` | Да | JWT для доступа |
| `refreshToken` | `String` | Да | Токен для получения новой пары |
| `tokenType` | `String` | Да | Сервис возвращает `Bearer` |
| `expiresIn` | `long` | Да | Срок действия access-токена в секундах |

### UserDto

Данные пользователя в ответе регистрации.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `Long` | Да | Числовой идентификатор пользователя |
| `email` | `String` | Да | Адрес электронной почты |
| `name` | `String` | Да | Имя пользователя |
| `phone` | `String` | Нет | Телефон, может быть `null` |

## Справочник городов

### CityDto

Запись о городе. `GET /cities` возвращает массив таких записей, `GET /cities/{id}` — одну запись по числовому идентификатору. Если такой записи нет, сервис возвращает `404 Not Found`.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `Long` | Да | Идентификатор записи |
| `code` | `String` | Да | Уникальный код города, до 8 символов |
| `name` | `String` | Да | Название города |
| `countryCode` | `String` | Да | Код страны, до 2 символов |
| `timezone` | `String` | Да | Часовой пояс, до 64 символов |
| `lat` | `Double` | Нет | Широта, может быть `null` |
| `lon` | `Double` | Нет | Долгота, может быть `null` |
| `airports` | `List<AirportDto>` | Нет | Аэропорты города |

#### `AirportDto`

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `code` | `String` | Да | Код аэропорта |
| `name` | `String` | Да | Название аэропорта |

## Ошибки HTTP API оркестратора

При поиске предложений и бронировании статусы и ошибки передаются на уровне API.

Пример ответа `409 Conflict` на выбор недоступного предложения:

```json
{
  "code": "OFFER_UNAVAILABLE",
  "message": "Предложение больше не доступно",
  "timestamp": "2026-10-16T07:12:07Z"
}
```

[Коды ошибок API](endpoints.md#коды-ошибок-api). После `CONCURRENT_MODIFICATION` перед повтором можно перечитать заказ. При таймауте бронирования оркестратор проверяет статус перед повтором операции.
