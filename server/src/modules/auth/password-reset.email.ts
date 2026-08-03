import { escapeHtml } from '../../lib/escape-html';

interface PasswordResetEmailParams {
  name: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export function buildPasswordResetEmail({
  name,
  resetUrl,
  expiresInMinutes,
}: PasswordResetEmailParams) {
  const subject = 'Відновлення пароля BookSwap';
  const text = [
    `Вітаємо, ${name}!`,
    '',
    'Ми отримали запит на зміну пароля вашого облікового запису BookSwap.',
    `Посилання діє ${expiresInMinutes} хвилин і може бути використане лише один раз:`,
    resetUrl,
    '',
    'Якщо ви не надсилали цей запит, просто проігноруйте лист.',
  ].join('\n');

  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;color:#1a1a1a;line-height:1.6;max-width:560px;margin:0 auto;">
    <h1 style="font-size:24px;margin-bottom:20px;">Відновлення пароля</h1>
    <p>Вітаємо, ${escapeHtml(name)}!</p>
    <p>Ми отримали запит на зміну пароля вашого облікового запису BookSwap.</p>
    <p>
      <a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:12px 20px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:8px;font-weight:700;">
        Встановити новий пароль
      </a>
    </p>
    <p style="color:#52525b;font-size:14px;">Посилання діє ${expiresInMinutes} хвилин і може бути використане лише один раз.</p>
    <hr style="border:none;border-top:1px solid #e4e4e7;margin:24px 0;" />
    <p style="color:#71717a;font-size:13px;">Якщо ви не надсилали цей запит, просто проігноруйте лист.</p>
  </div>`;

  return { subject, text, html };
}
