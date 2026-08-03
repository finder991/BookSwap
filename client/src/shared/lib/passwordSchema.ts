import { z } from 'zod';

export const newPasswordSchema = z
  .string()
  .min(8, 'Пароль має містити щонайменше 8 символів')
  .refine((value) => new TextEncoder().encode(value).length <= 72, {
    message: 'Пароль має містити не більше 72 байтів',
  });
