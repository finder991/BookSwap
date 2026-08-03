import { z } from 'zod';

export const emailField = z.string().trim().toLowerCase().pipe(z.email('Введіть коректну email-адресу'));
export const passwordField = z
  .string()
  .min(8, 'Пароль має містити щонайменше 8 символів')
  .max(100, 'Пароль має містити не більше 100 символів')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
    message: 'Пароль має містити не більше 72 байтів',
  });
export const nameField = z
  .string()
  .trim()
  .min(2, 'Ім’я має містити щонайменше 2 символи')
  .max(80, 'Ім’я має містити не більше 80 символів');

export const roleField = z.enum(['ADMIN', 'USER']);

export const idParamSchema = z.object({ id: z.uuid('Некоректний ідентифікатор') });
