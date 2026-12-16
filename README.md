# T-Travel
## Структура проекта
```
t-travel/
├── app/                                  # Maven multi-module, Java 25
│   ├── pom.xml                           # родительский: версии, плагины, список модулей
│   ├── contracts/                        # DTO и интерфейсы, общие для всех
│   │   └── pom.xml
│   ├── common/                           # общие утилиты
│   │   └── pom.xml
│   ├── orchestrator/                     # главный сервис
│   │   ├── pom.xml
│   │   └── src/
│   │       ├── main/java/ru/ttravel/orchestrator/
│   │       │   ├── api/            # контроллеры + SSE (то, что видит web)
│   │       │   ├── domain/         # сущности, enum статусов, репозит OrderService
│   │       │   ├── booking/        # подтверждение компонентов и компенсации
│   │       │   ├── providers/      # клиенты к поставщикам
│   │       │   ├── events/         # журнал событий (OrderEvent, EventService)
│   │       │   ├── notification/   # уведомления пользователю
│   │       │   └── recovery/       # фоновые задачи: рестарт, ретраи, таймауты
│   │       ├── main/resources/
│   │       │   ├── application.yml
│   │       │   └── db/migration/         # Потом добавиться, как соединим с бд
│   │       └── test/java/...             # Тож потом
│   └── suppliers/                        # имитаторы внешних поставщиков
│       ├── pom.xml
│       └── src/main/java/ru/ttravel/suppliers/
│           ├── airline/
│           ├── hotel/
│           ├── insurance/
│           ├── transfer/
│           └── faults/
├── web/                                  # React
├── contracts/openapi/                    # YAML-описания API
├── infra/
│   ├── docker-compose.yml
│   └── seed/
├── data/                                 # интеграционные чек-листы и инструкции
│   ├── frontend-integration-checklist.md
│   ├── backend-contract-gaps.md
│   └── frontend-run-instructions.md      # как запустить и потестировать сайт
├── docs/
├── .gitignore
├── .env.example
└── README.md
```

## Запуск

См. [data/frontend-run-instructions.md](data/frontend-run-instructions.md) — инструкция по запуску фронтенда и бэкенда локально, а также сценарии тестирования.