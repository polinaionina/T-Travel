# T-Travel

> Сервис для планирования путешествий: перелёт, отель, трансфер и страховка в одном заказе.

## Описание

**T-Travel** — учебное веб-приложение, в котором пользователь может собрать поездку из нескольких компонентов:

- выбрать направление и даты;
- подобрать перелёт, отель, трансфер и страховку;
- ввести данные пассажиров и контакты;
- оформить и оплатить заказ;
- просматривать историю поездок, детали заказа и уведомления;
- управлять профилем.

Бэкенд построен по микросервисной схеме: отдельные сервисы отвечают за авторизацию, справочники, имитаторы поставщиков и оркестрацию заказа. Фронтенд — одностраничное React-приложение.

## Стек технологий

**Фронтенд**

- React 19 + TypeScript 6
- Vite 8
- React Router 8
- Zustand (состояние)
- Zod (валидация)
- MUI 9
- react-imask (маски ввода)
- MSW (моки для демо-режима)

**Бэкенд**

- Java 25
- Maven multi-module
- Spring Boot
- PostgreSQL 17
- Flyway (миграции)
- Docker + Docker Compose

**Инфраструктура**

- Nginx (reverse proxy + статика)
- Yandex Cloud

## Быстрый старт

```bash
# Установка зависимостей
npm install
npm install --prefix web

# Запуск бэкенда и базы в Docker Compose
cp .env.example .env
# заполните DB_PASSWORD и JWT_SECRET
docker compose up --build

# Запуск фронтенда
cd web
npm run dev
```

После запуска фронтенд доступен на `http://localhost:5173`, бэкенд — на стандартных портах `8081–8085`.

## Структура проекта

```
t-travel/
├── app/                                  # Maven multi-module, Java 25
│   ├── pom.xml                           # родительский POM
│   ├── contracts/                        # DTO и интерфейсы, общие для всех сервисов
│   ├── common/                           # общие утилиты
│   ├── auth/                             # сервис авторизации (JWT)
│   ├── reference/                        # справочники городов и аэропортов
│   ├── orchestrator/                     # главный сервис: заказы, SSE, уведомления
│   └── suppliers/                        # имитаторы внешних поставщиков
├── web/                                  # React + Vite фронтенд
│   ├── src/
│   ├── public/
│   └── dist/                             # production-сборка
├── docker-compose.yml                    # Docker Compose: PostgreSQL + Java-сервисы
├── infra/
│   ├── nginx.conf                        # конфиг Nginx для production
│   └── seed/                             # начальные данные
├── data/                                 # инструкции и чек-листы
│   ├── frontend-run-instructions.md      # запуск, тестирование и деплой
│   ├── frontend-integration-checklist.md
│   └── backend-contract-gaps.md
├── .env.example                          # шаблон переменных окружения
├── .gitignore
└── README.md
```