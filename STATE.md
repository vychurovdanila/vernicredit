# STATE.md — Актуальный статус проекта Vernicredit

> Снимок состояния: **декабрь 2026**.

## 1. Backend — готово

- **База данных**: ORM-модели SQLAlchemy 2 (`user`, `application`, `document` и др.),
  сессии и база в `app/db`.
- **Миграции Alembic**: `0001_initial`, `0002_application_user_nullable` — применены.
- **Auth**: JWT-аутентификация (`/api/auth/*`) — регистрация, логин, роли. Пароли — bcrypt.
- **Applications API**: управление заявками (`/api/applications/*`) с защищённой
  загрузкой файлов договора в изолированное хранилище. Клиент отправляет заявку на
  проверку через `POST /api/applications/{id}/submit` (требует ≥1 документа, переводит
  в статус `audit`, идемпотентен).
- **Telegram-уведомления**: `app/services/telegram_notify.py` (`send_admin_notification`)
  — fire-and-forget уведомления админу о новых заявках и submit документов; без
  `TELEGRAM_BOT_TOKEN` тихо ничего не делает, запрос не ломается.
- **Health-check**: `/api/health`.
- **Конфиг**: `app/core/config.py` (Pydantic settings), строгий CORS (`ALLOWED_ORIGINS`).

## 2. Frontend — готово

- **Лендинг** (`app/page.tsx`) — 6 блоков по `docs/landing-brief.md`, дизайн-система
  (`#F4F7FB`, акцент `#1D4ED8`, подвал `rgb(5,20,55)`), SEO-микроразметка `FAQPage`.
- **3-шаговый экспресс-аудит** + калькулятор возврата (`components/Calculator.tsx`),
  QR-поток загрузки фото договора с телефона. Шаги 2–3 (результат и выбор канала связи)
  открываются в центрированном модальном окне с микро-анимацией (`modalPop`).
- **Кейсы**: модальные окна (`components/CaseModal.tsx`) + SSG-страницы `/cases/[slug]`.
- **Правовые разделы**: `/offer` (оферта), `/privacy` (политика конфиденциальности).
- **Личный кабинет `/lk`**: регистрация/вход, создание заявок, трекер этапов,
  защищённая загрузка страниц договора, кнопка «Отправить документы на проверку»
  и захват фото камерой на мобильных.
- **PWA**: `public/manifest.webmanifest` (standalone, `start_url: /lk`) и
  `public/sw.js` (service worker: кэш app-shell, Web Push, клик по уведомлению →
  фокус/открытие `/lk`); подключение manifest в `app/layout.tsx`, запрос разрешения
  на уведомления в `/lk`.
- **CRM-панель `/admin`**: дашборд менеджера — список заявок, фильтрация,
  обновление статуса и скачивание документов.
- **API-клиент**: `src/api/client.ts` (Axios). В production базовый URL — пустая
  строка (относительные `/api/...` через Nginx); для локальной разработки
  задаётся `NEXT_PUBLIC_API_URL=http://localhost:8000` в `frontend/.env.local`.

## 3. DevOps / Деплой — готово

- Production-сборка через Docker: `backend/Dockerfile`, `frontend/Dockerfile`
  (Next.js `output: "standalone"`), `deploy/nginx.conf` (reverse proxy).
- `docker-compose.yml` для деплоя из GitHub в Portainer на VPS: сервисы
  `backend`, `frontend`, `nginx`, named volumes `vernicredit_db` и
  `vernicredit_uploads`. Expose-порт `${APP_PORT:-80}`.
- Секреты (`SECRET_KEY`, `ALLOWED_ORIGINS`) задаются переменными окружения в
  Portainer, не хардкодятся.

## 4. Ближайшие этапы

1. **T-005** — Telegram: авторизация через Login Widget и привязка аккаунта (`telegram_links`)
   (уведомления админу уже реализованы).
2. **T-012** — AI-парсер договоров (автоизвлечение данных из загруженных страниц).
3. **T-013** — Hardening: проверка magic bytes загружаемых файлов и rate limiting.

Актуальный список задач и статусы — в [`TASKS.md`](TASKS.md).
