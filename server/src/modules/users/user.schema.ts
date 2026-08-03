import { z } from 'zod';
import { emailField, nameField, passwordField, roleField } from '../../lib/fields';

export const createUserSchema = z.object({
  name: nameField,
  email: emailField,
  password: passwordField,
  role: roleField.default('USER'),
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z
  .object({
    name: nameField.optional(),
    email: emailField.optional(),
    password: passwordField.optional(),
    role: roleField.optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Вкажіть хоча б одне поле для оновлення',
  });
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
