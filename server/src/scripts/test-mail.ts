import { env } from '../config/env';
import { sendMail, verifyMailConnection } from '../lib/mailer';
import { buildExchangeEmail } from '../modules/exchange/exchange.email';

async function main(): Promise<void> {
  await verifyMailConnection();
  const email = buildExchangeEmail({
    owner: { name: 'Олена' },
    requester: { name: 'Марко', email: 'marko@book-exchange.local' },
    book: { name: 'Кобзар', author: 'Тарас Шевченко' },
    requesterBooks: [{ name: 'Тигролови', author: 'Іван Багряний' }],
    message: 'Пропоную обмінятися книгами.',
    bookUrl: `${env.CLIENT_URL}/books/example`,
  });
  await sendMail({
    to: env.MAIL_TEST_TO,
    replyTo: 'marko@book-exchange.local',
    ...email,
  });
  console.info(`Тестовий лист надіслано на ${env.MAIL_TEST_TO}.`);
}

void main().catch((error: unknown) => {
  console.error('Не вдалося надіслати тестовий лист:', error);
  process.exit(1);
});
