import { z } from 'zod';
import { emailField, nameField, passwordField } from '../../lib/fields';

export const registerSchema = z.object({
  name: nameField,
  email: emailField,
  password: passwordField,
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Введіть пароль'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email: emailField });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, 'Некоректний токен відновлення'),
  password: passwordField,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

const emptyToNull = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;

export const updateProfileSchema = z
  .object({
    name: nameField.optional(),
    email: emailField.optional(),
    avatarUrl: z.preprocess(emptyToNull, z.url('Введіть коректне посилання на аватар').nullable()).optional(),
    currentPassword: z.string().min(1, 'Введіть поточний пароль').optional(),
  })
  .refine(
    (value) => value.name !== undefined || value.email !== undefined || value.avatarUrl !== undefined,
    {
      message: 'Вкажіть хоча б одне поле для оновлення',
    },
  );
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
