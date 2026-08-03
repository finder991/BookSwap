import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env';

let transporterPromise: Promise<Transporter> | null = null;

async function createTransporter(): Promise<Transporter> {
  if (env.SMTP_HOST && env.SMTP_PORT) {
    return nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      requireTLS: env.SMTP_REQUIRE_TLS,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: 10_000,
    });
  }

  const testAccount = await nodemailer.createTestAccount();
  console.info(`[пошта] SMTP не налаштовано — використовується Ethereal (${testAccount.user}).`);
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: { user: testAccount.user, pass: testAccount.pass },
  });
}

function getTransporter(): Promise<Transporter> {
  if (!transporterPromise) {
    transporterPromise = createTransporter().catch((error: unknown) => {
      transporterPromise = null;
      throw error;
    });
  }
  return transporterPromise;
}

export interface MailMessage {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
}

const pendingMailTasks = new Set<Promise<void>>();

export async function sendMail(message: MailMessage): Promise<void> {
  const transporter = await getTransporter();
  const info = await transporter.sendMail({ from: env.MAIL_FROM, ...message });

  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    console.info(`[пошта] Лист для ${message.to} надіслано — перегляд: ${previewUrl}`);
  } else {
    console.info(`[пошта] Лист для ${message.to} успішно передано SMTP-серверу.`);
  }
}

export async function verifyMailConnection(): Promise<void> {
  const transporter = await getTransporter();
  await transporter.verify();
}

export function enqueueMail(
  message: MailMessage,
  onError?: (error: unknown) => void | Promise<void>,
): void {
  const task = (async () => {
    try {
      await sendMail(message);
    } catch (error) {
      if (onError) {
        try {
          await onError(error);
        } catch (handlerError) {
          console.error('[пошта] Не вдалося обробити помилку доставки:', handlerError);
        }
      } else {
        console.error('[пошта] Не вдалося надіслати лист:', error);
      }
    }
  })();

  pendingMailTasks.add(task);
  void task.finally(() => pendingMailTasks.delete(task));
}

export async function waitForPendingMail(): Promise<void> {
  while (pendingMailTasks.size > 0) {
    await Promise.all(pendingMailTasks);
  }
}
