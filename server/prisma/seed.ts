import { prisma } from '../src/lib/prisma';
import { hashPassword } from '../src/lib/password';
import { env } from '../src/config/env';

const cover = (seed: string) => `https://picsum.photos/seed/${seed}/300/450`;

async function main(): Promise<void> {
  if (env.NODE_ENV === 'production') {
    throw new Error('Демо-дані заборонено завантажувати у production-середовищі');
  }
  if (!env.ALLOW_DEMO_SEED) {
    throw new Error('Для завантаження демо-даних встановіть ALLOW_DEMO_SEED=true');
  }

  const password = await hashPassword('password123');

  const admin = await prisma.user.upsert({
    where: { email: 'admin@bookexchange.dev' },
    update: { role: 'ADMIN', name: 'Адміністратор' },
    create: { name: 'Адміністратор', email: 'admin@bookexchange.dev', role: 'ADMIN', password },
  });

  const olena = await prisma.user.upsert({
    where: { email: 'olena@bookexchange.dev' },
    update: { name: 'Олена Коваль' },
    create: { name: 'Олена Коваль', email: 'olena@bookexchange.dev', role: 'USER', password },
  });

  const marko = await prisma.user.upsert({
    where: { email: 'marko@bookexchange.dev' },
    update: { name: 'Марко Іваненко' },
    create: { name: 'Марко Іваненко', email: 'marko@bookexchange.dev', role: 'USER', password },
  });

  const demoBooks = [
    {
      id: '10000000-0000-4000-8000-000000000001',
      name: 'Ім’я вітру',
      author: 'Патрік Ротфусс',
      ownerId: olena.id,
      photoUrl: cover('wind'),
    },
    {
      id: '10000000-0000-4000-8000-000000000002',
      name: 'Кобзар',
      author: 'Тарас Шевченко',
      ownerId: olena.id,
      photoUrl: cover('kobzar'),
    },
    {
      id: '10000000-0000-4000-8000-000000000003',
      name: 'Дюна',
      author: 'Френк Герберт',
      ownerId: olena.id,
      photoUrl: cover('dune'),
    },
    {
      id: '10000000-0000-4000-8000-000000000004',
      name: 'Гобіт',
      author: 'Дж. Р. Р. Толкін',
      ownerId: marko.id,
      photoUrl: cover('hobbit'),
    },
    {
      id: '10000000-0000-4000-8000-000000000005',
      name: '451° за Фаренгейтом',
      author: 'Рей Бредбері',
      ownerId: marko.id,
      photoUrl: cover('f451'),
    },
    {
      id: '10000000-0000-4000-8000-000000000006',
      name: 'Тигролови',
      author: 'Іван Багряний',
      ownerId: marko.id,
      photoUrl: cover('tiger'),
    },
    {
      id: '10000000-0000-4000-8000-000000000007',
      name: 'Чистий код',
      author: 'Роберт Мартін',
      ownerId: admin.id,
      photoUrl: cover('cleancode'),
    },
    {
      id: '10000000-0000-4000-8000-000000000008',
      name: 'Програміст-прагматик',
      author: 'Ендрю Гант',
      ownerId: admin.id,
      photoUrl: cover('pragmatic'),
    },
  ];

  await Promise.all(
    demoBooks.map(({ id, ...data }) =>
      prisma.book.upsert({
        where: { id },
        update: data,
        create: { id, ...data },
      }),
    ),
  );

  console.info('Демо-дані завантажено. Облікові записи (пароль: password123):');
  console.info('  admin@bookexchange.dev  (ADMIN)');
  console.info('  olena@bookexchange.dev  (USER)');
  console.info('  marko@bookexchange.dev  (USER)');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
