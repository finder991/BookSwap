import { z } from 'zod';

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const createPhotoUrlField = z.preprocess(
  emptyToUndefined,
  z.url('Введіть коректне посилання на фото').optional(),
);

const emptyToNull = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;

const updatePhotoUrlField = z.preprocess(
  emptyToNull,
  z.url('Введіть коректне посилання на фото').nullable().optional(),
);

export const createBookSchema = z.object({
  name: z.string().trim().min(1, 'Вкажіть назву книги').max(200),
  author: z.string().trim().min(1, 'Вкажіть автора').max(200),
  photoUrl: createPhotoUrlField,
});

export const updateBookSchema = z
  .object({
    name: z.string().trim().min(1, 'Вкажіть назву книги').max(200).optional(),
    author: z.string().trim().min(1, 'Вкажіть автора').max(200).optional(),
    photoUrl: updatePhotoUrlField,
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Вкажіть хоча б одне поле для оновлення',
  });

export const listBooksQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['name_asc', 'name_desc', 'author_asc', 'author_desc', 'newest']).default('name_asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});
export type ListBooksQuery = z.infer<typeof listBooksQuerySchema>;
