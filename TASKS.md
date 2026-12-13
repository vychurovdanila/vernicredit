# TASKS.md — Задачи проекта Vernicredit

Статусы: `done` — выполнено, `in progress` — в работе, `partial` — частично, `backlog` — в бэклоге.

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
| T-005 | Telegram: авторизация и уведомления | partial |
| T-006 | Лендинг (6 блоков) и калькулятор возврата | done |
| T-007 | Кейсы: модальные окна + SSG-страницы `/cases/[slug]` | done |
| T-008 | Оферта и Политика конфиденциальности (`/offer`, `/privacy`) | done |
| T-009 | Backend API заявок и защищённой загрузки файлов | done |
| T-010 | Личный кабинет клиента `/lk` | done |
| T-011 | CRM-панель менеджера `/admin` | done |
| T-015 | Submit документов клиентом на проверку (эндпоинт + кнопка в ЛК, мобильная камера) | done |
| T-016 | PWA (manifest + service worker) и push/email-уведомления | done |

## Эпик 3: Бэклог

| ID | Задача | Статус |
|----|--------|--------|
| T-012 | AI-парсер договоров | backlog |
| T-013 | Hardening: проверка magic bytes файлов и rate limiting | backlog |

## Эпик 4: DevOps / Деплой

| ID | Задача | Статус |
|----|--------|--------|
| T-014 | Production-сборка: Docker, Docker Compose, Nginx reverse proxy, деплой через Portainer | done |

### T-005 — Telegram: авторизация и уведомления

**Описание:** Вход через Telegram (Login Widget / бот-ссылка) с привязкой Telegram-аккаунта
к пользователю, а также отправка уведомлений о статусе заявок через бота.

**Предусловия:** T-004 (базовая JWT-аутентификация) — выполнено.

**Черновой объём работ:**
- Приём и валидация подписи Telegram Login Widget.
- Связывание Telegram-аккаунта с пользователем (таблица `telegram_links`).
- Выдача JWT после успешной авторизации через Telegram.
- Очередь и воркер отправки уведомлений через Bot API.

**Статус:** частично выполнено.
- ✅ Уведомления админу реализованы: `app/services/telegram_notify.py`
  (`send_admin_notification`, fire-and-forget, no-op без `TELEGRAM_BOT_TOKEN`),
  вызываются при создании заявки, её привязке к аккаунту и submit документов.
- ⏳ Авторизация через Telegram Login Widget и связывание аккаунта (`telegram_links`) —
  в бэклоге.

### T-015 — Submit документов клиентом на проверку

**Описание:** Клиент загружает страницы договора в Личном кабинете и отправляет заявку
на проверку юристу. Поддерживается съёмка документа камерой телефона.

**Состав:**
- Backend: `POST /api/applications/{id}/submit` — требует минимум один загруженный
  документ, переводит заявку в статус `audit`, пишет запись в `status_history` и
  уведомляет админа в Telegram. Идемпотентен; доступ — только к своим заявкам (чужой → 404).
- Frontend: кнопка «Отправить документы на проверку» в `/lk`, `submitApplication`
  в `src/api/client.ts`, захват фото камерой (`capture`) на мобильных.

**Статус:** выполнено (декабрь 2026). Проверено smoke-тестом API
(400 без документов, 201 загрузка, 200 → `audit` submit, идемпотентность, 404 на чужую заявку).

### T-016 — PWA и push/email-уведомления

**Описание:** Установка сайта как приложения (Add to Home Screen) и уведомления клиенту.

**Состав:**
- `public/manifest.webmanifest` — standalone-режим, иконки, `start_url: /lk`,
  цвета бренда (`#F4F7FB`, `#1D4ED8`).
- `public/sw.js` — service worker: кэш app-shell (network-first для навигации),
  обработка Web Push и клика по уведомлению с фокусом/открытием `/lk`.
- `app/layout.tsx` — подключение manifest и иконок; регистрация SW и запрос
  разрешения на уведомления в `/lk`.

**Статус:** выполнено (декабрь 2026). Frontend собирается без ошибок
(`next build` → 11 страниц, типы валидны).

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

