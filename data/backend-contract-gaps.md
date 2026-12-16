# T-Travel. Что сделать на бэкенде

Все задачи P0–P2 из предыдущей версии выполнены и покрыты тестами (`mvn test` проходит). Файл оставлен как сводка известных ограничений, которые ещё влияют на интеграцию.

## Известные ограничения

- `PATCH /auth/profile`: передача `null` для `birthDate`/`gender` не очищает поля. Java record не различает отсутствующее поле и явный `null`. Для точной PATCH-семантики понадобится `Optional`/`Map`.
- `fromPointId`/`toPointId` в трансфере пока не заполняются: в модели маршрута нет типа/ID точки, есть только строковые адреса и `cityId`.
- Оплата — заглушка: возвращает `paymentUrl` на симулятор и сразу переводит заказ в `CONFIRMED`.
- `marketingOptIn` не хранится в профиле: ни `UserDto`, ни `ProfileUpdateRequest` не содержат флага согласия на рассылку. Фронтенд сохраняет переключатель локально в обоих режимах; для полноценной синхронизации требуется поле на бэкенде.

## Проверенные ручки

- `GET /auth/profile`, `PATCH /auth/profile` — пользователь определяется по Bearer-токену.
- `POST /orders` — владелец берётся из JWT, тело необязательно, поддерживаются `title`, `destination`, `dateFrom`, `dateTo`.
- `PUT /orders/{id}/components/{type}` — поддерживает `items` для `FLIGHT` и `TRANSFER`.
- `PUT /orders/{id}/passengers`, `GET /orders/{id}/passengers` — сохраняют и отдают пассажиров, `citizenship`, `documentExpiry` и `contacts`.
- `POST /orders/{id}/submit` — возвращает `202` и `{ order, firstAttempt }`.
- `DELETE /orders/{id}/components/{componentId}` — удаляет страховку/трансфер.
- `POST /orders/{id}/payment` — инициирует оплату с `Idempotency-Key`.
- `GET /orders/{id}/stream` — SSE-поток событий `order-event`.
- `GET /notifications`, `POST /notifications/{id}/read` — список уведомлений и отметка прочитанным.
- `GET /cities` — возвращает аэропорты города.
- `GET /insurance/catalog`, `GET /insurance/offers` — каталог и пересчёт страховки.
