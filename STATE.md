# STATE.md — Актуальный статус проекта Vernicredit

> Снимок состояния: **декабрь 2026**.

## 1. Backend — готово

- **База данных**: ORM-модели SQLAlchemy 2 (`user`, `application`, `document` и др.),
  сессии и база в `app/db`.
- **Миграции Alembic**: `0001_initial`, `0002_application_user_nullable` — применены.
- **Auth**: JWT-аутентификация (`/api/auth/*`) — регистрация, логин, роли. Пароли — bcrypt.
- **Applications API**: управление заявками (`/api/applications/*`) с защищённой
  загрузкой файлов договора в изолированное хранилище.
- **Health-check**: `/api/health`.
- **Конфиг**: `app/core/config.py` (Pydantic settings), строгий CORS (`ALLOWED_ORIGINS`).

## 2. Frontend — готово

- **Лендинг** (`app/page.tsx`) — 6 блоков по `docs/landing-brief.md`, дизайн-система
  (`#F4F7FB`, акцент `#1D4ED8`, подвал `rgb(5,20,55)`), SEO-микроразметка `FAQPage`.
- **3-шаговый экспресс-аудит** + калькулятор возврата (`components/Calculator.tsx`),
  QR-поток загрузки фото договора с телефона.
- **Кейсы**: модальные окна (`components/CaseModal.tsx`) + SSG-страницы `/cases/[slug]`.
- **Правовые разделы**: `/offer` (оферта), `/privacy` (политика конфиденциальности).
- **Личный кабинет `/lk`**: регистрация/вход, создание заявок, трекер этапов,
  защищённая загрузка страниц договора.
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

1. **T-005** — Telegram-бот: авторизация (Login Widget) и уведомления о статусе заявок.
2. **T-012** — AI-парсер договоров (автоизвлечение данных из загруженных страниц).
3. **T-013** — Hardening: проверка magic bytes загружаемых файлов и rate limiting.

Актуальный список задач и статусы — в [`TASKS.md`](TASKS.md).
