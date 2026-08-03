import { escapeHtml } from '../../lib/escape-html';

interface BookRef {
  name: string;
  author: string;
}

export interface ExchangeEmailParams {
  owner: { name: string };
  requester: { name: string; email: string };
  book: BookRef;
  requesterBooks: BookRef[];
  message?: string;
  bookUrl: string;
}

export interface BuiltEmail {
  subject: string;
  text: string;
  html: string;
}

const formatBook = ({ name, author }: BookRef): string => `${name} — ${author}`;

export function buildExchangeEmail(params: ExchangeEmailParams): BuiltEmail {
  const { owner, requester, book, requesterBooks, message, bookUrl } = params;

  const subject = `Запит на обмін книги «${book.name}»`;

  const collection =
    requesterBooks.length > 0
      ? requesterBooks.map(formatBook)
      : ['Книг для обміну ще немає'];

  const text = [
    `Вітаємо, ${owner.name}!`,
    '',
    `${requester.name} (${requester.email}) хоче обмінятися на вашу книгу «${book.name}» — ${book.author}.`,
    ...(message ? ['', `Повідомлення: ${message}`] : []),
    '',
    'Книги, запропоновані для обміну:',
    ...collection.map((line) => `  • ${line}`),
    '',
    `Переглянути книгу: ${bookUrl}`,
    '',
    'Дайте відповідь на цей лист, щоб домовитися про обмін.',
  ].join('\n');

  const html = `
  <div style="font-family: Arial, Helvetica, sans-serif; color: #1a1a1a; line-height: 1.6;">
    <p>Вітаємо, ${escapeHtml(owner.name)}!</p>
    <p>
      <strong>${escapeHtml(requester.name)}</strong>
      (<a href="mailto:${escapeHtml(requester.email)}">${escapeHtml(requester.email)}</a>)
      хоче обмінятися на вашу книгу
      <strong>&laquo;${escapeHtml(book.name)}&raquo;</strong> — ${escapeHtml(book.author)}.
    </p>
    ${message ? `<p style="padding:12px 16px;background:#f4f4f5;border-radius:8px;"><em>${escapeHtml(message)}</em></p>` : ''}
    <p style="margin-bottom:4px;"><strong>Книги, запропоновані для обміну:</strong></p>
    <ul>
      ${collection.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
    </ul>
    <p><a href="${escapeHtml(bookUrl)}" style="color:#4f46e5;">Переглянути книгу &rarr;</a></p>
    <hr style="border:none;border-top:1px solid #e4e4e7;margin:20px 0;" />
    <p style="color:#71717a;font-size:13px;">Дайте відповідь на цей лист, щоб домовитися про обмін.</p>
  </div>`;

  return { subject, text, html };
}
