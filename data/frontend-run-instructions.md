# T-Travel. Запуск и тестирование фронтенда

Инструкция по запуску веб-приложения локально и проверке интеграции с бэкендом.

## Что понадобится

- Node.js 20+ и npm
- Java 25 и Maven 3.9+ (если запускаете бэкенд без Docker)
- Docker и Docker Compose (если запускаете бэкенд в контейнерах)
- Git Bash или аналогичный терминал (проект разрабатывался под Windows)

## Установка зависимостей

```bash
# Корневые хуки и lint-staged
npm install

# Зависимости фронтенда
npm install --prefix web
```

## Вариант 1. Бэкенд в Docker Compose

В корне проекта есть `docker-compose.yml`, который поднимает PostgreSQL, auth, orchestrator, suppliers и reference.

1. Создайте файл `.env` в корне проекта:

```env
DB_PASSWORD=postgres
JWT_SECRET=your-256-bit-secret-here-minimum-32-characters-long
```

2. Запустите сервисы:

```bash
docker compose up --build
```

3. Дождитесь, пока все сервисы станут здоровыми. Orchestrator доступен на `http://localhost:8082`, auth — `http://localhost:8083`.

> После изменений в Java-коде пересоберите образы: `docker compose up --build`.

## Вариант 2. Бэкенд локально через Maven

1. Запустите PostgreSQL (порт `5433`, БД `reference`, пользователь `postgres`, пароль из `DB_PASSWORD`).
2. Соберите и запустите модули в нужном порядке:

```bash
cd app
mvn install -DskipTests

# Справочник городов и аэропортов
mvn -pl reference spring-boot:run

# Имитаторы поставщиков
mvn -pl suppliers spring-boot:run -Dspring-boot.run.arguments="--reference.url=http://localhost:8085"

# Сервис авторизации
mvn -pl auth spring-boot:run

# Оркестратор
mvn -pl orchestrator spring-boot:run -Dspring-boot.run.arguments="--suppliers.url=http://localhost:8081"
```

## Запуск фронтенда

### С реальным бэкендом

Если бэкенд запущен на стандартных портах, достаточно:

```bash
cd web
npm run dev
```

Vite сам поднимет dev-сервер и настроит прокси:

- `/auth/*` → `http://127.0.0.1:8083`
- `/orders/*`, `/offers/*`, `/notifications/*` → `http://127.0.0.1:8082`
- `/cities/*` → `http://127.0.0.1:8085`
- `/insurance/catalog`, `/insurance/offers` → `http://127.0.0.1:8081`

Если сервисы работают на других адресах, создайте файл `web/.env.local`:

```env
AUTH_URL=http://localhost:8083
ORCHESTRATOR_URL=http://localhost:8082
REFERENCE_URL=http://localhost:8085
SUPPLIERS_URL=http://localhost:8081
```

### В демо-режиме (MSW)

Для запуска с мок-заглушками создайте `web/.env.local`:

```env
VITE_ENABLE_MSW=true
```

В этом режиме:

- авторизация имитируется (`demo@ttravel.ru` / `demo1234`);
- поиск предложений и бронирование работают на моках;
- оплата, удаление компонентов, SSE и серверные профили недоступны.

## Сброс ресурсов и чистое тестирование

Чтобы начать тестирование с чистого листа — удалить все заказы, пользователей и бронирования — есть два способа.

### Способ 1. Полный сброс через Docker Compose

Остановить контейнеры и удалить volume с данными PostgreSQL:

```bash
docker compose down -v
```

Затем поднять всё заново:

```bash
docker compose up --build
```

Все схемы (`auth`, `orchestrator`, `suppliers`, `reference`) будут созданы заново через Flyway.

### Способ 2. Выборочная очистка через pgAdmin / psql

Подключиться к базе можно на `localhost:5433`, БД `reference`, пользователь `postgres`, пароль из `.env` (`DB_PASSWORD`).

**Через psql (PowerShell/Git Bash):**

```bash
docker exec -it ttravel-postgres psql -U postgres -d reference
```

В psql переключиться на схему оркестратора и удалить заказы:

```sql
SET search_path TO orchestrator;
TRUNCATE TABLE trip_order CASCADE;
TRUNCATE TABLE order_component CASCADE;
TRUNCATE TABLE component_attempt CASCADE;
```

Удалить пользователей (схема `auth`):

```sql
SET search_path TO auth;
TRUNCATE TABLE app_user CASCADE;
TRUNCATE TABLE user_credential CASCADE;
TRUNCATE TABLE refresh_token CASCADE;
```

> `CASCADE` нужен, чтобы вместе с родительскими таблицами очистились зависимые записи.

### Настройка pgAdmin

1. Установите pgAdmin (или используйте pgAdmin из Docker: `docker run -p 5050:80 -e PGADMIN_DEFAULT_EMAIL=admin@admin.com -e PGADMIN_DEFAULT_PASSWORD=admin dpage/pgadmin4`).
2. Зарегистрируйте сервер:
   - **Host**: `localhost`
   - **Port**: `5433`
   - **Database**: `reference`
   - **Username**: `postgres`
   - **Password**: пароль из `.env`
3. После подключения откройте `Databases → reference → Schemas` — там будут схемы `auth`, `orchestrator`, `suppliers`, `reference`.
4. Через контекстное меню схемы → `Query Tool` можно выполнять SQL-запросы.

## Сборка production-версии

```bash
cd web
npm run build
```

Результат попадает в `web/dist`. Для проверки собранного бандла:

```bash
npm run preview
```

## Проверка функционала

### Регистрация и вход

1. Откройте `http://localhost:5173`.
2. Зарегистрируйте нового пользователя: фамилия и имя, email, пароль от 8 символов.
3. После регистрации откроется форма поездки.

### Сборка поездки

1. Выберите город вылета, город назначения, даты и пассажиров.
2. На вкладке «Перелёт» выберите рейс.
3. На вкладке «Отель» выберите отель и, при необходимости, даты проживания.
4. На вкладке «Трансфер» выберите трансфер или пропустите шаг.
5. На вкладке «Страховка» выберите программу или пропустите шаг.
6. Введите данные пассажиров и контакты, нажмите «Продолжить».

### Проверка заказа

1. На экране «Проверка заказа» убедитесь, что статусы компонентов обновляются.
2. При необходимости удалите трансфер или страховку кнопкой «Удалить».
3. Когда статус заказа перейдёт в `PAYMENT_PENDING`, нажмите «Перейти к оплате». Кнопка перенаправит на `paymentUrl` симулятора; в текущей реализации бэкенд сразу переводит заказ в `CONFIRMED`.

### Мои поездки

1. После подтверждения заказа перейдите в «Мои поездки».
2. Кликните карточку поездки — откроется детали заказа с актуальным статусом, маршрутом и суммой.
3. Проверьте кнопку «Отменить поездку» для заказов в статусах `DRAFT`, `ACTION_REQUIRED`, `PAYMENT_FAILED` или `NEEDS_HELP`.

### Профиль

1. Откройте профиль через меню пользователя.
2. Сохраните личные данные (имя, фамилию, дату рождения, пол).
3. Сохраните контакты (email, телефон) отдельно от личных данных.
4. Проверьте переключатель «Я хочу получать предложения об акциях и скидках».

### Уведомления

1. Нажмите на колокольчик в шапке.
2. Убедитесь, что список уведомлений загружается через `GET /notifications`.
3. Отметьте непрочитанные уведомления прочитанными.

## Типичные проблемы

- **CORS-ошибки**: убедитесь, что `CORS_ALLOWED_ORIGINS` в `docker-compose.yml` включает `http://localhost:5173`, либо запускайте фронтенд через Vite-прокси.
- **Ошибка 401**: токен мог истечь; обновите страницу и войдите снова. Фронтенд автоматически обновляет access-токен через `POST /auth/refresh`.
- **SSE не приходит**: современные браузеры поддерживают `fetch` + `ReadableStream` для SSE. Если поток недоступен, фронтенд автоматически переходит на опрос `GET /orders/{id}`.
- **MSW в dev-режиме**: моки включаются только при `VITE_ENABLE_MSW=true` в `web/.env.local`. По умолчанию `npm run dev` подключается к реальному бэкенду на стандартных портах.
- **403 при ручных запросах в Git Bash**: `curl` в Git Bash может отправлять русские буквы не в UTF-8. Сохраняйте JSON в файл и используйте `--data-binary @file.json`, либо используйте `Invoke-RestMethod` в PowerShell.

## Команды для разработки

```bash
cd web
npm run dev        # dev-сервер
npm run build      # production-сборка
npm run preview    # предпросмотр production-сборки
npm run lint       # проверка eslint
npm run lint:fix   # автоисправление eslint
npm run format     # форматирование prettier
```
