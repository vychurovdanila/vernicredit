# TASKS.md — Задачи проекта Vernicredit

Статусы: `done` — выполнено, `in progress` — в работе, `backlog` — в бэклоге.

## Эпик 1: Фундамент

| ID | Задача | Статус |
|----|--------|--------|
| T-001 | Модели данных и миграции (users, roles, applications и др.) | done |
| T-002 | Скелет backend (FastAPI, SQLAlchemy, Alembic, конфиг) | done |
| T-003 | Health-check и структура API (`/api/health`) | done |
| T-004 | Аутентификация JWT: регистрация, логин, роли (`/api/auth/*`) | done |

## Эпик 2: MVP-фичи

| ID | Задача | Статус |
|----|--------|--------|
| T-005 | Telegram-бот: авторизация и уведомления | backlog |
| T-006 | Лендинг (6 блоков) и калькулятор возврата | done |
| T-007 | Кейсы: модальные окна + SSG-страницы `/cases/[slug]` | done |
| T-008 | Оферта и Политика конфиденциальности (`/offer`, `/privacy`) | done |
| T-009 | Backend API заявок и защищённой загрузки файлов | done |
| T-010 | Личный кабинет клиента `/lk` | done |
| T-011 | CRM-панель менеджера `/admin` | done |

## Эпик 3: Бэклог

| ID | Задача | Статус |
|----|--------|--------|
| T-011 | CRM-панель менеджера `/admin` | done |
| T-012 | AI-парсер договоров | backlog |
| T-013 | Hardening: проверка magic bytes файлов и rate limiting | backlog |

## Эпик 4: DevOps / Деплой

| ID | Задача | Статус |
|----|--------|--------|
| T-014 | Production-сборка: Docker, Docker Compose, Nginx reverse proxy, деплой через Portainer | done |

### T-005 — Telegram-бот: авторизация и уведомления

**Описание:** Реализовать вход через Telegram (Login Widget / бот-ссылка), привязку
Telegram-аккаунта к существующему пользователю и отправку уведомлений о статусе
заявок через бота.

**Предусловия:** T-004 (базовая JWT-аутентификация) — выполнено.

**Черновой объём работ:**
- Приём и валидация подписи Telegram Login Widget.
- Связывание Telegram-аккаунта с пользователем (таблица `telegram_links`).
- Выдача JWT после успешной авторизации через Telegram.
- Очередь и воркер отправки уведомлений через Bot API.

**Статус:** в бэклоге, старт после T-004.

### T-011 — CRM-панель менеджера `/admin`

**Описание:** Внутренняя панель для менеджеров: список заявок, смена этапов трекера,
просмотр загруженных документов, заметки по коммуникации. Доступ — строго через
`require_role("admin")`.

**Статус:** выполнено. Реализованы backend API (`/api/admin/applications`) и
frontend-дашборд `/admin` с фильтрацией по статусу, обновлением заявок и
скачиванием документов по защищённому каналу.

### T-012 — AI-парсер договоров

**Описание:** Автоматическое извлечение ключевых данных из загруженных страниц
кредитного договора (тип кредита, банк, сумма, навязанные услуги) для ускорения аудита.

**Статус:** в бэклоге.

### T-013 — Hardening: проверка magic bytes файлов и rate limiting

**Описание:** Проверка реального типа загружаемых файлов по magic bytes (а не только
по расширению/MIME) и rate limiting на публичных и auth-эндпоинтах.

**Статус:** в бэклоге.

### T-014 — Production-сборка и деплой (Docker / Portainer)

**Описание:** Подготовлена production-сборка проекта для деплоя из GitHub в
Portainer на VPS (работа по IP с последующим переходом на `vernicredit.ru`).

**Состав:**
- `backend/Dockerfile` — Python 3.11-slim, установка `requirements.txt`,
  каталоги `/app/data` и `/app/storage/uploads`, запуск
  `alembic upgrade head && uvicorn app.main:app`.
- `backend/.dockerignore` — исключены `.venv`, `__pycache__`, `*.db`, `storage/`, `.env`.
- `frontend/Dockerfile` — multi-stage Node 20-alpine, `npm ci && npm run build`,
  standalone-рантайм `node server.js` на порту 3000, build-arg `NEXT_PUBLIC_API_URL`.
- `frontend/.dockerignore` — исключены `node_modules`, `.next`, `.git`.
- `deploy/nginx.conf` — reverse proxy: `/api/` → `backend:8000`, `/` → `frontend:3000`,
  `client_max_body_size 20M`.
- `docker-compose.yml` — сервисы `backend`, `frontend`, `nginx`, named volumes
  `vernicredit_db` и `vernicredit_uploads`, порт `${APP_PORT:-80}`.

**Статус:** выполнено (декабрь 2026).

