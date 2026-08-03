import 'dotenv/config';
import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);
const optionalString = z.preprocess(emptyToUndefined, z.string().optional());
const optionalPort = z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional());
const originField = (defaultValue: string) =>
  z
    .url()
    .default(defaultValue)
    .refine((value) => {
      const url = new URL(value);
      return (
        url.pathname === '/' &&
        !url.search &&
        !url.hash &&
        !url.username &&
        !url.password
      );
    }, 'Вкажіть origin без шляху, параметрів або фрагмента')
    .transform((value) => new URL(value).origin);

const extractMailbox = (value: string): string => {
  const angleAddress = value.match(/<([^<>]+)>\s*$/)?.[1];
  return (angleAddress ?? value).trim();
};
const booleanField = z.preprocess((value) => {
  if (typeof value !== 'string') return value;
  if (value.toLowerCase() === 'true') return true;
  if (value.toLowerCase() === 'false') return false;
  return value;
}, z.boolean());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().positive().default(4000),
  TRUST_PROXY: z.coerce.number().int().min(0).max(3).default(0),
  ALLOW_DEMO_SEED: booleanField.default(false),

  DATABASE_URL: z.string().min(1, 'Не вказано DATABASE_URL'),

  JWT_SECRET: z.string().min(16, 'JWT_SECRET має містити щонайменше 16 символів'),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^[1-9]\d*[smhd]$/, 'Вкажіть JWT_EXPIRES_IN у форматі 15m, 24h або 7d')
    .default('7d'),
  PASSWORD_RESET_EXPIRES_MINUTES: z.coerce.number().int().positive().max(1440).default(30),

  CLIENT_URL: originField('http://localhost:5173'),
  SERVER_URL: originField('http://localhost:4000'),

  SMTP_HOST: optionalString,
  SMTP_PORT: optionalPort,
  SMTP_USER: optionalString,
  SMTP_PASS: optionalString,
  SMTP_SECURE: booleanField.default(false),
  SMTP_REQUIRE_TLS: booleanField.default(false),
  MAIL_FROM: z.string().min(3).default('Book Exchange <no-reply@book-exchange.local>'),
  MAIL_TEST_TO: z.string().email().default('test@book-exchange.local'),
}).superRefine((value, context) => {
  if (value.NODE_ENV === 'production' && (!value.SMTP_HOST || !value.SMTP_PORT)) {
    context.addIssue({
      code: 'custom',
      path: ['SMTP_HOST'],
      message: 'SMTP_HOST і SMTP_PORT обов’язкові у production-середовищі',
    });
  }
  if (value.NODE_ENV === 'production' && !value.SMTP_SECURE && !value.SMTP_REQUIRE_TLS) {
    context.addIssue({
      code: 'custom',
      path: ['SMTP_REQUIRE_TLS'],
      message: 'У production-середовищі SMTP має вимагати TLS',
    });
  }
  if (value.NODE_ENV === 'production' && !value.CLIENT_URL.startsWith('https://')) {
    context.addIssue({
      code: 'custom',
      path: ['CLIENT_URL'],
      message: 'CLIENT_URL має використовувати HTTPS у production-середовищі',
    });
  }
  if (value.NODE_ENV === 'production' && !value.SERVER_URL.startsWith('https://')) {
    context.addIssue({
      code: 'custom',
      path: ['SERVER_URL'],
      message: 'SERVER_URL має використовувати HTTPS у production-середовищі',
    });
  }
  if (value.NODE_ENV === 'production' && value.JWT_SECRET.length < 32) {
    context.addIssue({
      code: 'custom',
      path: ['JWT_SECRET'],
      message: 'JWT_SECRET має містити щонайменше 32 символи у production-середовищі',
    });
  }
  if (
    value.NODE_ENV === 'production' &&
    value.JWT_SECRET.toLowerCase().includes('change-me')
  ) {
    context.addIssue({
      code: 'custom',
      path: ['JWT_SECRET'],
      message: 'Замініть шаблонний JWT_SECRET у production-середовищі',
    });
  }
  if (Boolean(value.SMTP_USER) !== Boolean(value.SMTP_PASS)) {
    context.addIssue({
      code: 'custom',
      path: ['SMTP_USER'],
      message: 'SMTP_USER і SMTP_PASS потрібно вказувати разом',
    });
  }
  if (!z.email().safeParse(extractMailbox(value.MAIL_FROM)).success) {
    context.addIssue({
      code: 'custom',
      path: ['MAIL_FROM'],
      message: 'MAIL_FROM має містити коректну email-адресу',
    });
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = z.treeifyError(parsed.error);
  console.error('Некоректна конфігурація середовища:', JSON.stringify(issues, null, 2));
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
