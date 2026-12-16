# T-Travel Orchestrator — API endpoints

Документ описывает пользовательские HTTP-эндпоинты оркестратора для сценария поэтапного бронирования поездки.

## Общие правила

- Базовый путь: `/`.
- Даты и время: ISO-8601 UTC.
- Денежные значения: целые числа в копейках + код валюты ISO 4217.
- Все эндпоинты требуют JWT-авторизации. Передайте `Authorization: Bearer <accessToken>`.
- `Idempotency-Key` обязателен для `POST /orders`.
- `requestHash` вычисляется сервером и сохраняется внутри заказа; клиент его не передаёт.
- Новый заказ создаётся со статусом `DRAFT`, `totalPrice = 0` и обязательной валютой `RUB`.
- Идентификатор предложения поставщика (`offerId`) — строка.
- Актуальным считается компонент данного типа с наибольшим `id`; старые компоненты сохраняются для истории.

## Авторизация

Оркестратор не реализует собственную регистрацию. Используйте сервис `auth`:

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`

После входа/регистрации получите `accessToken` и передавайте его в заголовке `Authorization: Bearer <token>`.

## 1. Создать или получить текущий заказ

`POST /orders`

Заголовки:

```http
Content-Type: application/json
Authorization: Bearer <access-token>
Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000
```

Тело (опционально, поля игнорируются):

```json
{
  "userId": 7
}
```

> В текущей реализации `userId` берётся из JWT, тело запроса может быть пустым.

Поведение:
- Если заказа с парой `(userId из JWT, Idempotency-Key)` нет — создать `DRAFT`.
- Если заказ уже существует — вернуть тот же заказ в его текущем состоянии.
- Повторный запрос не создаёт второй заказ.

Ответы:
- `201 Created` — заказ создан.
- `200 OK` — возвращён существующий заказ.
- `400 VALIDATION_ERROR` — некорректное тело или отсутствует обязательный заголовок.
- `401 Unauthorized` — отсутствует или невалиден JWT.
- `409 CONCURRENT_MODIFICATION` — конфликт конкурентного изменения, если не удалось разрешить гонку повторным чтением.

## 2. Получить заказ

`GET /orders/{orderId}`

Параметры пути:
- `orderId` — идентификатор заказа.

Ответ: актуальный `OrderView` / `OrderDto`, включая компоненты, общую стоимость, статус и:
- `actionRequiredFor` — тип компонента, требующего действия пользователя, либо `null`;
- `holdUntil` — ближайший срок окончания удержания активной брони либо `null`.

Ответы:
- `200 OK`
- `401 Unauthorized`
- `404 ORDER_NOT_FOUND`

## 3. Получить список заказов пользователя

`GET /orders?status=DRAFT&page=0&size=20`

Параметры:
- `status` — необязательный фильтр.
- `page` — номер страницы.
- `size` — размер страницы (максимум 100).

> `userId` определяется из JWT, параметр `userId` в query не передаётся.

Ответ: страница заказов пользователя.

Ответы:
- `200 OK`
- `401 Unauthorized`
- `400 VALIDATION_ERROR`

## 4. Выбрать или заменить компонент поездки

`PUT /orders/{orderId}/components/{type}`

`type`: `FLIGHT`, `HOTEL`, `INSURANCE`, `TRANSFER`.

Тело:

```json
{
  "offerId": "fl-2201",
  "offer": {
    "departureAirport": "SVX",
    "arrivalAirport": "AER",
    "flightNumber": "SU1001"
  }
}
```

> Поле `offer` опционально. Если передано, оркестратор сохранит снимок предложения (`offer_snapshot`).

Поведение:
1. Заказ должен быть в `DRAFT` или `ACTION_REQUIRED`.
2. При замене прежняя активная бронь этого типа отменяется у поставщика.
3. Создаётся новый компонент, фиксируются цена и снимок предложения.
4. Оркестратор синхронно резервирует предложение у поставщика.
5. При успехе компонент получает `RESERVED`, устанавливается `deadlineAt` (удержание 15 минут), пересчитывается стоимость заказа.
6. Возвращается обновлённый заказ.

Ответы:
- `200 OK` — компонент успешно зарезервирован.
- `400 VALIDATION_ERROR` — неверный тип или тело.
- `401 Unauthorized`
- `404 ORDER_NOT_FOUND`
- `409 OFFER_UNAVAILABLE` — предложение недоступно.
- `409 INVALID_STATUS_TRANSITION` — выбор запрещён в текущем статусе заказа.
- `503 SUPPLIER_UNAVAILABLE` — поставщик недоступен.

## 5. Подтвердить собранную поездку

`POST /orders/{orderId}/submit`

Тело отсутствует.

Поведение:
- Допустимые исходные статусы: `DRAFT`, `ACTION_REQUIRED`.
- Все актуальные выбранные компоненты должны быть `RESERVED`.
- Для подтверждения заказа должны быть выбраны обязательные компоненты: `FLIGHT` и `HOTEL`.
- Оркестратор переводит заказ в `CONFIRMING` и запускает последовательное подтверждение компонентов в фоне в порядке `stepNo`.
- Уже подтверждённые компоненты пропускаются.
- Если запрос повторён, когда заказ уже `CONFIRMING`, возвращается текущее состояние без второго запуска процесса.

Ответы:
- `202 Accepted` — процесс подтверждения запущен или заказ уже `CONFIRMING`.
- `401 Unauthorized`
- `404 ORDER_NOT_FOUND`
- `409 INVALID_STATUS_TRANSITION`
- `409 VALIDATION_ERROR` — не все обязательные компоненты выбраны или не все компоненты зарезервированы.

Тело ответа:

```json
{
  "order": {
    "id": 101,
    "userId": 7,
    "status": "CONFIRMING",
    "totalPrice": 4200000,
    "currency": "RUB",
    "components": []
  },
  "firstAttempt": {
    "id": 5,
    "componentId": 1001,
    "operation": "CONFIRM",
    "requestId": "101:1001:CONFIRM",
    "result": null,
    "error": null,
    "startedAt": "2026-10-16T07:12:05Z",
    "finishedAt": null
  }
}
```

> В текущей реализации оплата — заглушка: заказы в `PAYMENT_PENDING` автоматически переходят в `CONFIRMED`. Статус `PAYMENT_FAILED` в MVP не используется.

## 6. Отменить поездку

`POST /orders/{orderId}/cancel`

Тело:

```json
{
  "reason": "Пользователь отказался от поездки"
}
```

> Поле `reason` принимается, но в текущей реализации не сохраняется.

Допустимые исходные статусы: `DRAFT`, `ACTION_REQUIRED`, `PAYMENT_FAILED`, `CANCELLING`, `NEEDS_HELP`.

Поведение:
- Заказ переводится в `CANCELLING` (для `ACTION_REQUIRED`/`NEEDS_HELP`).
- Активные брони отменяются у поставщиков в обратном порядке шагов.
- Если все брони сняты — `CANCELLED`.
- Если отмена не удалась — `NEEDS_HELP`.

Ответы:
- `202 Accepted` — отмена запущена.
- `401 Unauthorized`
- `404 ORDER_NOT_FOUND`
- `409 INVALID_STATUS_TRANSITION`

## 7. Получить события заказа

`GET /orders/{orderId}/events`

Необязательный query-параметр:
- `componentId` — вернуть события только указанного компонента.

Ответ:
- без `componentId` — журнал событий заказа;
- с `componentId` — журнал событий компонента.

Ответы:
- `200 OK`
- `401 Unauthorized`
- `404 ORDER_NOT_FOUND`
- `404 COMPONENT_NOT_FOUND`

## 8. Получать события в реальном времени

`GET /orders/{orderId}/stream`

Тип ответа: `text/event-stream` (SSE).

Используется web-клиентом во время подтверждения и отмены, чтобы получать новые события по мере их записи в журнал. После подключения клиент может запросить актуальный снимок через `GET /orders/{orderId}`.

> SSE-эндпоинт не отправляет историю событий при подключении.

Ответы:
- `200 OK` — SSE-поток.
- `401 Unauthorized`
- `404 ORDER_NOT_FOUND`

## 9. Получить попытки операций компонента

`GET /orders/{orderId}/components/{componentId}/attempts`

Ответ: список попыток `RESERVE`, `CONFIRM`, `CANCEL`, `STATUS` для компонента, включая результат, ошибку, requestId и время выполнения.

Ответы:
- `200 OK`
- `401 Unauthorized`
- `404 ORDER_NOT_FOUND`
- `404 COMPONENT_NOT_FOUND`

## 10. Оплатить заказ

`POST /orders/{orderId}/payment`

Тело отсутствует. Обязательный заголовок:

```http
Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000
```

Поведение:
- Доступен только в статусе `PAYMENT_PENDING`.
- В текущей реализации оплата — заглушка: заказ сразу переходит в `CONFIRMED`.
- Возвращает `PaymentResponse` с `paymentUrl`.

Ответы:
- `200 OK` — оплата инициирована.
- `401 Unauthorized`
- `404 ORDER_NOT_FOUND`
- `409 INVALID_STATUS_TRANSITION` / `VALIDATION_ERROR` — оплата недоступна в текущем статусе.

## 11. Удалить опциональный компонент

`DELETE /orders/{orderId}/components/{componentId}`

Удаляет страховку или трансфер из заказа, отменяя бронь у поставщика.

Ответы:
- `200 OK` — компонент удалён, возвращается обновлённый заказ.
- `401 Unauthorized`
- `404 ORDER_NOT_FOUND` / `COMPONENT_NOT_FOUND`
- `409 INVALID_STATUS_TRANSITION` — удаление недоступно в текущем статусе.

## 12. Сохранить данные пассажиров и контакты

`PUT /orders/{orderId}/passengers`

Тело:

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

Поле `contacts` опционально. Данные сохраняются в заказе и возвращаются через `GET /orders/{orderId}/passengers`.

Ответы:
- `204 No Content`
- `401 Unauthorized`
- `404 ORDER_NOT_FOUND`
- `400 VALIDATION_ERROR`

## 13. Получить уведомления

`GET /notifications?unread=true`

Параметры:
- `unread` — необязательный boolean; `true` возвращает только непрочитанные, отсутствие/`false` — все уведомления.

> `userId` определяется из JWT.

Ответ: список уведомлений пользователя.

Ответы:
- `200 OK`
- `401 Unauthorized`
- `400 VALIDATION_ERROR`

## 14. Отметить уведомление прочитанным

`POST /notifications/{notificationId}/read`

Тело отсутствует.

Ответы:
- `204 No Content`
- `401 Unauthorized`
- `404 NOTIFICATION_NOT_FOUND`

## 15. Получить профиль пользователя

`GET /auth/profile`

Возвращает данные текущего пользователя (`UserDto`).

Ответы:
- `200 OK`
- `401 Unauthorized`

## 16. Обновить профиль пользователя

`PATCH /auth/profile`

Тело:

```json
{
  "name": "Иван",
  "phone": "+79001234567"
}
```

Ответы:
- `200 OK` — обновлённый `UserDto`.
- `401 Unauthorized`
- `400 VALIDATION_ERROR`

## Статусы заказа

`DRAFT`, `CONFIRMING`, `ACTION_REQUIRED`, `PAYMENT_PENDING`, `PAYMENT_FAILED`, `CONFIRMED`, `CANCELLING`, `NEEDS_HELP`, `CANCELLED`.

> `PAYMENT_FAILED` зарезервирован, но в текущей реализации не используется — оплата всегда успешна.

## Статусы компонента

`PENDING`, `RESERVING`, `RESERVED`, `CONFIRMED`, `FAILED`, `UNKNOWN`, `COMPENSATING`, `CANCELLED`.

## Коды ошибок API

| HTTP | Код | Значение |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Ошибка валидации запроса |
| 401 | — | Требуется аутентификация |
| 404 | `ORDER_NOT_FOUND` | Заказ не найден |
| 404 | `NOTIFICATION_NOT_FOUND` | Уведомление не найдено |
| 404 | `COMPONENT_NOT_FOUND` | Компонент не найден |
| 409 | `INVALID_STATUS_TRANSITION` | Недопустимый переход статуса |
| 409 | `CONCURRENT_MODIFICATION` | Конфликт конкурентного изменения |
| 409 | `OFFER_UNAVAILABLE` | Предложение недоступно |
| 503 | `SUPPLIER_UNAVAILABLE` | Поставщик недоступен |
| 500 | `INTERNAL_ERROR` | Внутренняя ошибка |

> Код `ORDER_NOT_READY` из предыдущей версии документации не возвращается — вместо него используется `VALIDATION_ERROR`.

## Важные временные ограничения

- Удержание успешно зарезервированного компонента: 15 минут.
- Ожидание действия пользователя до автоматического отката: 30 минут.
- Страховка — самостоятельный шаг; замена перелёта или отеля не меняет её.
- Подтверждение компонентов выполняется последовательно: перелёт → отель → страховка → трансфер.
- Для подтверждения заказа обязательны `FLIGHT` и `HOTEL`. `INSURANCE` и `TRANSFER` опциональны.
