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
- **API-клиент**: `src/api/client.ts` (Axios, `NEXT_PUBLIC_API_URL`).

## 3. Ближайшие этапы

1. **T-005** — Telegram-бот: авторизация (Login Widget) и уведомления о статусе заявок.
2. **T-011** — CRM-панель менеджера `/admin` (внутри ролевой модели, `require_role`).
3. **T-012** — AI-парсер договоров (автоизвлечение данных из загруженных страниц).
4. **T-013** — Hardening: проверка magic bytes загружаемых файлов и rate limiting.

Актуальный список задач и статусы — в [`TASKS.md`](TASKS.md).
