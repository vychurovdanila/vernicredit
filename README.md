# Vernicredit (Верни Кредит)

B2C-платформа для **законного возврата навязанных страховок, карт помощи на дорогах и
дополнительных услуг** по кредитам (автокредиты, потребительские кредиты, кредитные карты)
в рамках **353-ФЗ** («О потребительском кредите (займе)») и **152-ФЗ** («О персональных данных»).

**Как работает модель:**
1. Бесплатный экспресс-аудит кредитного договора.
2. Проверка договора и стратегия юристов.
3. Пошаговое сопровождение клиента (готовые шаблоны писем в банк, клиент действует сам).
4. Постоплата **30–50%** только после зачисления денег на карту клиента.

---

## Ключевые модули MVP

- **Публичный лендинг** — 3-шаговый экспресс-аудит, QR-поток загрузки фото договора с
  телефона, SEO-микроразметка (`FAQPage`).
- **База реальных кейсов возвратов** — модальные окна на лендинге плюс отдельные
  SSG-страницы `/cases/[slug]`.
- **Правовые разделы** — публичная оферта `/offer` и политика конфиденциальности `/privacy`.
- **Личный кабинет клиента `/lk`** — регистрация/вход, создание заявок, трекер этапов
  и защищённая загрузка страниц договора.
- **Backend API (FastAPI)** — JWT-аутентификация, управление заявками, изолированное
  файловое хранилище документов.

---

## Технологический стек

**Frontend**
- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS 3.4
- Axios
- Lucide (иконки)

**Backend**
- Python 3.11+
- FastAPI
- SQLAlchemy 2
- Alembic (миграции)
- Pydantic v2
- SQLite (локально) / PostgreSQL (продакшн)

---

## Структура репозитория

```text
vernicredit/
├── backend/                # FastAPI API
│   ├── alembic/            # Миграции (versions/0001_initial.py, 0002_...)
│   ├── app/
│   │   ├── api/            # Роутеры: auth, applications, health, deps
│   │   ├── core/           # Конфиг и безопасность (JWT)
│   │   ├── db/             # Сессии и база SQLAlchemy
│   │   ├── models/         # ORM-модели
│   │   └── schemas/        # Pydantic-схемы
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
├── frontend/               # Next.js приложение
│   ├── app/                # Лендинг, /lk, /cases/[slug], /offer, /privacy
│   ├── components/         # Calculator, CaseModal и др.
│   ├── src/                # API-клиент и данные кейсов
│   ├── tailwind.config.ts
│   └── package.json
├── docs/                   # Бизнес-документы (landing-brief.md)
├── BRIEF.md
├── STATE.md
├── AGENTS.md
├── TASKS.md
└── README.md
```

---

## Локальный запуск

### 1. Backend

```powershell
cd backend

# Активация виртуального окружения (Windows)
.\.venv\Scripts\Activate.ps1

# Установка зависимостей
pip install -r requirements.txt

# Настройка окружения
Copy-Item .env.example .env
# Сгенерировать SECRET_KEY: openssl rand -hex 32, затем вписать в .env

# Применение миграций
alembic upgrade head

# Запуск API
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

```powershell
cd frontend

# Установка зависимостей
npm install

# Настройка окружения (NEXT_PUBLIC_API_URL=http://localhost:8000)
Copy-Item .env.example .env.local

# Запуск dev-сервера
npm run dev
```

Лендинг будет доступен на `http://localhost:3000`, API — на `http://localhost:8000`.

---

## Переменные окружения

**backend/.env** (см. `backend/.env.example`):

| Переменная | Назначение |
|------------|------------|
| `DATABASE_URL` | Строка подключения к БД (SQLite локально / PostgreSQL в проде) |
| `SECRET_KEY` | Ключ подписи JWT (`openssl rand -hex 32`) |
| `ALGORITHM` | Алгоритм подписи JWT (`HS256`) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Время жизни access-токена |
| `ALLOWED_ORIGINS` | Список разрешённых CORS-origins (без wildcards) |

**frontend/.env.local** (см. `frontend/.env.example`):

| Переменная | Назначение |
|------------|------------|
| `NEXT_PUBLIC_API_URL` | Базовый URL backend API |

---

## Безопасность и 152-ФЗ

- **Персональные данные** обрабатываются в рамках 152-ФЗ; документы клиентов хранятся
  в изолированном файловом хранилище, доступ к которому ограничен правами пользователя.
- **Пароли** хранятся только в виде bcrypt-хэшей; аутентификация — по JWT-токенам.
- **Секреты** вынесены в `.env` (файл в `.gitignore`); приложение не должно стартовать
  без заданных переменных окружения.
- **CORS** настроен строго: только необходимые origins, `allow_credentials` согласован
  с использованием Bearer-токенов, методы и заголовки — без `*`.
