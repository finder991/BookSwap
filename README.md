# BookSwap

Сервіс обміну книгами. Користувачі додають власні книги, переглядають каталог,
надсилають пропозиції обміну та керують отриманими запитами.

## Стек

- React, TypeScript, MUI, TanStack Query, Zustand
- Express, TypeScript, Prisma, PostgreSQL
- JWT, bcrypt, Zod, Nodemailer
- Mailpit для локальної перевірки email

## Реалізовано

- реєстрація, вхід і відновлення пароля;
- профіль користувача з аватаром;
- додавання, редагування та видалення власних книг;
- завантаження обкладинки файлом або через URL;
- пошук, сортування та серверна пагінація каталогу;
- вибір книг, запропонованих для обміну;
- прийняття або відхилення запиту з фактичною зміною власників книг;
- вхідні сповіщення та історія надісланих пропозицій;
- керування користувачами й книгами для адміністратора.

## Локальний запуск

Потрібні Node.js 20.19+ і Docker.

### 1. PostgreSQL і Mailpit

```bash
docker compose up -d
```

- PostgreSQL: `localhost:5432`
- Mailpit: [http://127.0.0.1:8025](http://127.0.0.1:8025)

### 2. Сервер

```bash
cd server
cp .env.example .env
npm install
npm run db:create
npm run prisma:migrate
npm run dev
```

API працюватиме на [http://localhost:4000](http://localhost:4000).

### 3. Клієнт

```bash
cd client
npm install
npm run dev
```

Застосунок працюватиме на [http://localhost:5173](http://localhost:5173).

## Демо-дані

Seed додає або оновлює лише фіксовані демо-записи й не очищає дані користувачів.
Для його запуску тимчасово встановіть у `server/.env`:

```env
ALLOW_DEMO_SEED=true
```

Після цього виконайте:

```bash
npm run db:seed
```

| Email | Пароль | Роль |
| --- | --- | --- |
| `admin@bookexchange.dev` | `password123` | Admin |
| `olena@bookexchange.dev` | `password123` | User |
| `marko@bookexchange.dev` | `password123` | User |

## Перевірка пошти

Сервер надсилає локальні листи через Mailpit. Окремий тест SMTP:

```bash
cd server
npm run mail:test
```

Після запуску лист з’явиться у [Mailpit](http://127.0.0.1:8025).

## Корисні команди

Із кореня проєкту:

```bash
npm run lint
npm run typecheck
npm run build
npm run db:migrate
npm run db:seed
npm run mail:test
```

Окремий запуск застосунків:

```bash
npm run dev:server
npm run dev:client
```

## Структура

```text
book-exchange/
├── client/          React-застосунок
├── server/          Express API і Prisma
└── docker-compose.yml
```

Налаштування середовища описані у `server/.env.example`.

У production міграції застосовуються командою `npm run prisma:deploy` перед
запуском API.
