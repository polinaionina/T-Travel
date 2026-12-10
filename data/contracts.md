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
- `id`, `userId`, `orderId` и `componentId` — integer. `offerId` и `externalBookingId` — varchar(255).
- Пример денежного значения. Цена `4200000` с `currency: RUB` означает 42 000 ₽.
- Календарные даты передаются в формате `YYYY-MM-DD`.
- В текущем API авторизации нет. `userId` передаётся в теле создания заказа и в параметрах списков заказов и уведомлений.

### Java DTO

Модели модуля `contracts` объявлены как Java `record` и `enum`. Модели Offer, Booking, Order и Auth сверены с веткой `origin/ionina/orchestrator`, Reference — с `origin/shanina/simulator`.

В таблицах «Не задано» означает, что исходники DTO и найденные места его использования не устанавливают обязательность поля. Пометка «при наличии» указывает, когда поле заполняется.

- В моделях Order идентификаторы имеют тип `UUID`. В `UserDto` и `CityDto` идентификаторы имеют тип `Long`.
- `BigDecimal` используется для денежных значений.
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
| `city` | Город для поиска по месту, например для гостиницы. |
| `dateFrom`, `dateTo` | Границы периода поиска. Набор обязательных параметров зависит от типа предложения. |

#### Ответ поиска

```json
{
  "availableOffers": [
    {
      "type": "FLIGHT",
      "offerId": "fl-2201",
      "price": 4200000,
      "currency": "RUB",
      "offer": {
        "from": "SVX",
        "to": "AER",
        "departure": "2026-11-02T04:30:00Z"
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

Пример JSON.

```json
{
  "availableOffers": [
    {
      "type": "FLIGHT",
      "offerId": "2201",
      "price": 42000.5,
      "currency": "RUB",
      "offer": {
        "departureAirport": "SVX",
        "arrivalAirport": "AER",
        "departureDateTime": "2027-01-15T09:30:00",
        "arrivalDateTime": "2027-01-15T11:10:00",
        "airline": "Пример Эйр",
        "flightNumber": "EX220",
        "fare": "Эконом",
        "baggage": "23 кг",
        "handLuggage": "10 кг",
        "refundConditions": "Возврат со сбором"
      }
    }
  ]
}
```

#### OfferDto

Общая модель предложения.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `type` | `OfferType` | Определяет форму `offer` | Тип предложения |
| `offerId` | `String` | Не задано | Идентификатор предложения у поставщика |
| `price` | `BigDecimal` | Не задано | Стоимость предложения |
| `currency` | `String` | Не задано | Валюта стоимости |
| `offer` | `T` | Не задано | Детали конкретного предложения |

Тип поля `offer` зависит от `type`: `FLIGHT` — `FlightOffer`, `HOTEL` — `HotelOffer`, `INSURANCE` — `InsuranceOffer`, `TRANSFER` — `TransferOffer`.

Пример JSON.

```json
{
  "type": "FLIGHT",
  "offerId": "2201",
  "price": 42000.5,
  "currency": "RUB",
  "offer": {
    "departureAirport": "SVX",
    "arrivalAirport": "AER",
    "departureDateTime": "2027-01-15T09:30:00",
    "arrivalDateTime": "2027-01-15T11:10:00",
    "airline": "Пример Эйр",
    "flightNumber": "EX220",
    "fare": "Эконом",
    "baggage": "23 кг",
    "handLuggage": "10 кг",
    "refundConditions": "Возврат со сбором"
  }
}
```

#### OfferType

Тип предложения принимает одно из следующих значений.

- `FLIGHT` — авиаперелёт
- `HOTEL` — отель
- `INSURANCE` — страхование
- `TRANSFER` — трансфер

Пример JSON.

```json
"FLIGHT"
```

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

Пример JSON.

```json
{
  "departureAirport": "SVX",
  "arrivalAirport": "AER",
  "departureDateTime": "2027-01-15T09:30:00",
  "arrivalDateTime": "2027-01-15T11:10:00",
  "airline": "Пример Эйр",
  "flightNumber": "EX220",
  "fare": "Эконом",
  "baggage": "23 кг",
  "handLuggage": "10 кг",
  "refundConditions": "Возврат со сбором"
}
```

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

Пример JSON.

```json
{
  "name": "Пример Отель",
  "address": "Сочи, Курортный проспект, 10",
  "rating": 4.7,
  "roomType": "Двухместный",
  "capacity": 2,
  "checkIn": "2027-01-15",
  "checkOut": "2027-01-18",
  "mealPlan": "Завтрак",
  "amenities": [
    "Wi-Fi"
  ],
  "cancellationConditions": "Бесплатная отмена за 48 часов"
}
```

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

Пример JSON.

```json
{
  "programName": "Путешествие",
  "coverageAmount": 1000000,
  "currency": "RUB",
  "coveredRisks": [
    "Неотложная медицинская помощь"
  ],
  "validFrom": "2027-01-15",
  "validUntil": "2027-01-18",
  "insuranceConditions": "Действует в пределах поездки"
}
```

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

Пример JSON.

```json
{
  "transportType": "Минивэн",
  "departureAddress": "Аэропорт Сочи",
  "destinationAddress": "Сочи, Курортный проспект, 10",
  "departureDateTime": "2027-01-15T12:00:00",
  "passengerCapacity": 4,
  "luggage": "До четырёх чемоданов"
}
```

## Заказы

### HTTP-формат заказа

При создании заказа `components` — пустой массив, а `actionRequiredFor` и `holdExpiresAt` равны `null`. Ответы на чтение и изменение отдельного заказа используют [`OrderView`](#orderview). В запросе отмены поле `reason` можно опустить.

#### OrderView

Пример после выбора перелёта.

```json
{
  "id": 101,
  "userId": 7,
  "status": "DRAFT",
  "totalPrice": 4200000,
  "currency": "RUB",
  "failureReason": null,
  "actionRequiredFor": null,
  "holdExpiresAt": "2026-10-16T07:25:05Z",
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
        "from": "SVX",
        "to": "AER",
        "departure": "2026-11-02T04:30:00Z"
      },
      "attemptsCount": 1,
      "lastError": null
    }
  ]
}
```

- `components` содержит актуальный компонент каждого выбранного типа.
- `totalPrice` учитывает только актуальные компоненты.
- `stepNo` задаёт последовательность подтверждения. Перелёт — 1, гостиница — 2, страховка — 3, трансфер — 4.
- `offerId` берётся из `provider_offer_id`, `offer` — из `offer_snapshot`. Снимок фиксирует условия на момент выбора.
- `attemptsCount` и `lastError` вычисляются по записям `ComponentAttempt`.
- `actionRequiredFor` содержит тип первого по `stepNo` актуального компонента, который нужно выбрать заново (статус `FAILED` или `CANCELLED` при сборке или восстановлении заказа). Например, при отказе гостиницы фронтенд получает `HOTEL` и открывает её шаг. Если замена не требуется, поле равно `null`.
- `holdExpiresAt` — ближайший `deadlineAt` среди актуальных компонентов в `RESERVED`, либо `null`, если удерживаемых броней нет.

#### Список заказов

Нумерация страниц начинается с нуля. В примере страница пустая. При наличии заказов `items` содержит объекты [`OrderView`](#orderview).

```json
{
  "items": [],
  "page": 0,
  "size": 20,
  "totalElements": 0
}
```

#### Статусы и типы

| Сущность | Значения |
|---|---|
| Заказ | [Статусы заказа](endpoints.md#статусы-заказа) |
| Компонент | [Статусы компонента](endpoints.md#статусы-компонента) |
| Тип компонента | `FLIGHT`, `HOTEL`, `INSURANCE`, `TRANSFER` |
| Уведомление | `UNREAD`, `READ` |

### Java-модели заказа

Используются для передачи информации о заказах, их компонентах, истории операций и уведомлениях.

#### OrderDto

Общая информация о заказе.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `UUID` | Не задано | Идентификатор заказа |
| `userId` | `UUID` | Не задано | Идентификатор пользователя |
| `status` | `String` | Не задано | Статус заказа |
| `totalPrice` | `BigDecimal` | Не задано | Итоговая стоимость |
| `currency` | `String` | Не задано | Валюта заказа |
| `failureReason` | `String` | При наличии ошибки | Причина ошибки |
| `requiredAction` | `String` | Если требуется действие пользователя | Действие, требуемое от пользователя |
| `holdUntil` | `OffsetDateTime` | При наличии удерживаемой брони | Срок удержания бронирования |
| `components` | `List<OrderComponentDto>` | Не задано | Список компонентов заказа |

Доменные статусы заказа перечислены в [контрактах фронт-бэк](#статусы-и-типы). DTO хранит статус строкой.

Пример JSON.

```json
{
  "id": "b9004b7f-d105-4b2d-84be-10e39c5f8c58",
  "userId": "136a51ca-950c-4a7c-8ded-8581ba5c1f96",
  "status": "DRAFT",
  "totalPrice": 42000.5,
  "currency": "RUB",
  "failureReason": null,
  "requiredAction": null,
  "holdUntil": "2027-01-10T12:30:00+05:00",
  "components": [
    {
      "id": "c59f0a26-f4a7-45ff-baad-5f2049a321ac",
      "type": "FLIGHT",
      "status": "RESERVED",
      "price": 42000.5,
      "currency": "RUB",
      "offerId": "2201",
      "externalBookingId": "88231",
      "offer": {
        "departureAirport": "SVX",
        "arrivalAirport": "AER",
        "departureDateTime": "2027-01-15T09:30:00",
        "arrivalDateTime": "2027-01-15T11:10:00",
        "airline": "Пример Эйр",
        "flightNumber": "EX220",
        "fare": "Эконом",
        "baggage": "23 кг",
        "handLuggage": "10 кг",
        "refundConditions": "Возврат со сбором"
      }
    }
  ]
}
```

#### OrderComponentDto

Информация об отдельном компоненте заказа.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `UUID` | Не задано | Идентификатор компонента |
| `type` | `OfferType` | Не задано | Тип компонента |
| `status` | `String` | Не задано | Статус компонента |
| `price` | `BigDecimal` | Не задано | Стоимость компонента |
| `currency` | `String` | Не задано | Валюта |
| `offerId` | `String` | Не задано | Идентификатор исходного предложения |
| `externalBookingId` | `String` | При наличии брони у поставщика | Идентификатор бронирования у поставщика |
| `offer` | `Object` | Не задано | Детали предложения |

После успешного резервирования `ComponentStateMachine` переводит компонент из `RESERVING` в `RESERVED`. Поле `OrderDto.status` хранит состояние заказа из `OrderStateMachine`. [Статусы заказа и компонентов](#статусы-и-типы).

Поле `offer` объявлено как `Object`. Пример содержит детали перелёта.

Пример JSON.

```json
{
  "id": "c59f0a26-f4a7-45ff-baad-5f2049a321ac",
  "type": "FLIGHT",
  "status": "RESERVED",
  "price": 42000.5,
  "currency": "RUB",
  "offerId": "2201",
  "externalBookingId": "88231",
  "offer": {
    "departureAirport": "SVX",
    "arrivalAirport": "AER",
    "departureDateTime": "2027-01-15T09:30:00",
    "arrivalDateTime": "2027-01-15T11:10:00",
    "airline": "Пример Эйр",
    "flightNumber": "EX220",
    "fare": "Эконом",
    "baggage": "23 кг",
    "handLuggage": "10 кг",
    "refundConditions": "Возврат со сбором"
  }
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
  "payload": { "failedComponentId": 1002 },
  "createdAt": "2026-10-16T07:12:07Z"
}
```

`componentId` равен `null` для события всего заказа. Примеры `eventType` — `ORDER_CREATED`, `COMPONENT_RESERVED`, `COMPONENT_CONFIRMED`, `COMPONENT_CONFIRM_FAILED`, `STATUS_CHANGED`, `RETRY`, `PRICE_CHANGED`, `COMPENSATION_STARTED`, `ORDER_CANCELLED`.

#### Обновления в реальном времени

Получив `order-event`, фронтенд обновляет состояние через `GET /orders/{id}`.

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
| `id` | `UUID` | Не задано | Идентификатор события |
| `eventType` | `String` | Не задано | Тип события |
| `description` | `String` | Не задано | Описание события |
| `createdAt` | `OffsetDateTime` | Не задано | Дата и время события |

Доменные значения `EventType` — `ORDER_CREATED`, `COMPONENT_RESERVED`, `COMPONENT_RESERVE_FAILED`, `ORDER_SUBMITTED`, `COMPONENT_CONFIRMED`, `COMPONENT_CONFIRM_FAILED`, `PRICE_CHANGED`, `RESERVATION_EXPIRED`, `RETRY`, `ACTION_REQUIRED`, `ORDER_CONFIRMED`, `COMPENSATION_STARTED`, `COMPONENT_CANCELLED`, `ORDER_CANCELLED`, `COMPENSATION_FAILED`, `STATUS_CHANGED`.

Пример JSON.

```json
{
  "id": "fda1b30f-26b8-42eb-86e7-9eab33f57519",
  "eventType": "COMPONENT_RESERVED",
  "description": "Перелёт зарезервирован",
  "createdAt": "2027-01-10T12:15:00+05:00"
}
```

#### ComponentAttemptDto

Информация о попытке обращения к поставщику.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `UUID` | Не задано | Идентификатор попытки |
| `componentId` | `UUID` | Не задано | Идентификатор компонента заказа |
| `attemptNumber` | `Integer` | Не задано | Номер попытки |
| `operation` | `String` | Не задано | Выполняемая операция |
| `status` | `String` | Не задано | Результат попытки |
| `errorMessage` | `String` | При наличии ошибки | Сообщение об ошибке |
| `createdAt` | `OffsetDateTime` | Не задано | Дата и время попытки |

Доменные значения `AttemptOperation` — `RESERVE`, `CONFIRM`, `CANCEL`, `STATUS`. Значения `AttemptResult` — `SUCCESS`, `FAILED`, `TIMEOUT`. `errorMessage` содержит текст ошибки.

Пример JSON.

```json
{
  "id": "69225e03-7980-4761-a320-d31fc8389f44",
  "componentId": "c59f0a26-f4a7-45ff-baad-5f2049a321ac",
  "attemptNumber": 1,
  "operation": "CONFIRM",
  "status": "TIMEOUT",
  "errorMessage": "Поставщик не ответил вовремя",
  "createdAt": "2027-01-10T12:15:00+05:00"
}
```

#### NotificationDto

Уведомление пользователя.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `UUID` | Не задано | Идентификатор уведомления |
| `orderId` | `UUID` | Не задано | Идентификатор заказа |
| `type` | `String` | Не задано | Тип уведомления |
| `title` | `String` | Не задано | Заголовок |
| `message` | `String` | Не задано | Текст уведомления |
| `read` | `boolean` | Значение Java всегда задано, наличие ключа JSON не оговорено | Признак прочтения |
| `createdAt` | `OffsetDateTime` | Не задано | Дата и время создания |

`read` принимает `true` или `false`. `type` — строка, `ORDER_UPDATE` приведён для примера.

Пример JSON.

```json
{
  "id": "cb8eaf33-b632-4341-b42a-bbac11b9a2c6",
  "orderId": "b9004b7f-d105-4b2d-84be-10e39c5f8c58",
  "type": "ORDER_UPDATE",
  "title": "Заказ обновлён",
  "message": "Перелёт зарезервирован",
  "read": false,
  "createdAt": "2027-01-10T12:15:00+05:00"
}
```

## Пассажиры и требования к бронированию

### Черновик HTTP-запроса

В [сценарии](userflow.md#2-страницы-и-что-происходит-в-оркестраторе) данные пассажиров вводятся после выбора компонентов. Формат сохранения пока требует согласования. Черновой вариант — `PUT /orders/{id}/passengers` с полным списком и ответом `204`.

```json
{
  "passengers": [
    {
      "name": "Андреева Алёна Сергеевна",
      "birthDate": "2001-07-29",
      "docsId": "000123456",
      "sex": "Ж",
      "comment": null
    }
  ]
}
```

### Java-модели бронирования

Используются при передаче данных пассажиров и требований поставщикам во время бронирования.

#### PassengerDto

Данные одного пассажира.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `firstName` | `String` | Не задано | Имя |
| `lastName` | `String` | Не задано | Фамилия |
| `middleName` | `String` | При наличии, правило требует согласования | Отчество |
| `birthDate` | `LocalDate` | Не задано | Дата рождения |
| `documentType` | `String` | Не задано | Тип документа |
| `documentNumber` | `String` | Не задано | Номер документа |
| `gender` | `PassengerGender` | Не задано | Пол |
| `comment` | `String` | При наличии, правило требует согласования | Дополнительный комментарий |

`documentType` — строка. Значение `PASSPORT` приведено для примера, перечень типов документов DTO не задаёт.

Пример JSON.

```json
{
  "firstName": "Алёна",
  "lastName": "Андреева",
  "middleName": "Сергеевна",
  "birthDate": "2001-07-29",
  "documentType": "PASSPORT",
  "documentNumber": "000123456",
  "gender": "FEMALE",
  "comment": null
}
```

#### PassengerListRequest

Запрос с данными участников поездки.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `passengers` | `List<PassengerDto>` | Не задано | Список пассажиров |

Минимальный размер списка и способ сохранения пока требуют согласования.

Пример JSON.

```json
{
  "passengers": [
    {
      "firstName": "Алёна",
      "lastName": "Андреева",
      "middleName": "Сергеевна",
      "birthDate": "2001-07-29",
      "documentType": "PASSPORT",
      "documentNumber": "000123456",
      "gender": "FEMALE",
      "comment": null
    }
  ]
}
```

#### PassengerGender

Пол пассажира принимает одно из следующих значений.

- `MALE` — мужской
- `FEMALE` — женский
- `OTHER` — другой
- `NOT_SPECIFIED` — не указан

Пример JSON.

```json
"FEMALE"
```

#### BookingRequirements

Требования конкретного предложения к бронированию.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `passengerCount` | `Integer` | Не задано | Требуемое количество пассажиров |
| `requiredDocuments` | `List<String>` | Не задано | Список необходимых документов |
| `additionalData` | `Map<String, String>` | Не задано | Дополнительные данные для бронирования |

Содержимое `requiredDocuments` и `additionalData` зависит от требований предложения.

Пример JSON.

```json
{
  "passengerCount": 1,
  "requiredDocuments": [
    "PASSPORT"
  ],
  "additionalData": {
    "language": "ru"
  }
}
```

## Регистрация и токены

Контракты используются в сервисе авторизации. Для запросов с `@Valid` нарушение ограничений полей приводит к HTTP `400`. Ошибки сервиса выражаются HTTP-статусами. Фиксированный JSON ошибок в этих DTO не задан. Токены в примерах условные.

### RegisterRequest

Тело `POST /auth/register`. Создаёт пользователя по адресу электронной почты и паролю.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `email` | `String` | Да | Непустой email, до 255 символов |
| `password` | `String` | Да | Непустой пароль, от 8 до 72 символов |
| `name` | `String` | Да | Непустое имя, до 255 символов |
| `phone` | `String` | Нет | Телефон, до 255 символов |

Успех — `201 Created` с [RegisterResponse](#registerresponse). Если email уже зарегистрирован, сервис возвращает `409 Conflict`.

Пример JSON.

```json
{
  "email": "alena@example.com",
  "password": "example-password",
  "name": "Алёна Андреева"
}
```

### RegisterResponse

Ответ успешной регистрации с данными пользователя и токенами.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `user` | `UserDto` | Да | Зарегистрированный пользователь |
| `tokens` | `AuthResponse` | Да | Выданные токены |

Пример JSON.

```json
{
  "user": {
    "id": 7,
    "email": "alena@example.com",
    "name": "Алёна Андреева",
    "phone": null
  },
  "tokens": {
    "accessToken": "example-access-token",
    "refreshToken": "example-refresh-token",
    "tokenType": "Bearer",
    "expiresIn": 900
  }
}
```

### LoginRequest

Тело `POST /auth/login`. Проверяет email и пароль.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `email` | `String` | Да | Непустой email |
| `password` | `String` | Да | Непустой пароль |

Успех — `200 OK` с [AuthResponse](#authresponse). Неверные учётные данные приводят к `401 Unauthorized`.

Пример JSON.

```json
{
  "email": "alena@example.com",
  "password": "example-password"
}
```

### RefreshRequest

Тело `POST /auth/refresh`. Обменивает действующий refresh-токен на новую пару токенов.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `refreshToken` | `String` | Да | Непустой refresh-токен |

Успех — `200 OK` с [AuthResponse](#authresponse). Неизвестный, просроченный или отозванный токен приводит к `401 Unauthorized`.

Пример JSON.

```json
{
  "refreshToken": "example-refresh-token"
}
```

### LogoutRequest

Тело `POST /auth/logout`. Отзывает refresh-токен.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `refreshToken` | `String` | Да | Непустой refresh-токен |

Ответ — `204 No Content`, в том числе когда токен не найден.

Пример JSON.

```json
{
  "refreshToken": "example-refresh-token"
}
```

### AuthResponse

Пара токенов после входа, обновления токенов или регистрации.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `accessToken` | `String` | Да | JWT для доступа |
| `refreshToken` | `String` | Да | Токен для получения новой пары |
| `tokenType` | `String` | Да | Сервис возвращает `Bearer` |
| `expiresIn` | `long` | Да | Срок действия access-токена в секундах |

Пример JSON.

```json
{
  "accessToken": "example-access-token",
  "refreshToken": "example-refresh-token",
  "tokenType": "Bearer",
  "expiresIn": 900
}
```

### UserDto

Данные пользователя в ответе регистрации.

| Поле | Тип Java | Обязательность | Описание |
|---|---|---|---|
| `id` | `Long` | Да | Числовой идентификатор пользователя |
| `email` | `String` | Да | Адрес электронной почты |
| `name` | `String` | Да | Имя пользователя |
| `phone` | `String` | Нет | Телефон, может быть `null` |

Пример JSON.

```json
{
  "id": 7,
  "email": "alena@example.com",
  "name": "Алёна Андреева",
  "phone": null
}
```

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

Пример JSON.

```json
{
  "id": 1,
  "code": "SVX",
  "name": "Екатеринбург",
  "countryCode": "RU",
  "timezone": "Asia/Yekaterinburg",
  "lat": 56.8389,
  "lon": 60.6057
}
```

## Ошибки HTTP API оркестратора

При поиске предложений и бронировании статусы и ошибки передаются на уровне API.

Пример ответа `409 Conflict` на выбор недоступного предложения.

```json
{
  "code": "OFFER_UNAVAILABLE",
  "message": "Предложение больше недоступно",
  "details": {
    "type": "HOTEL",
    "offerId": "ht-0987"
  }
}
```

[Коды ошибок API](endpoints.md#коды-ошибок-api). После `CONCURRENT_MODIFICATION` перед повтором можно перечитать заказ. При таймауте бронирования оркестратор проверяет статус перед повтором операции.
