import type { Request, Response } from 'express';
import { env } from '../../config/env';
import { idParamSchema } from '../../lib/fields';
import { createBookSchema, listBooksQuerySchema, updateBookSchema } from './book.schema';
import { removeUploadedFile } from '../../middleware/upload';
import * as bookService from './book.service';

const uploadedPhotoUrl = (req: Request): string | undefined =>
  req.file ? `${env.SERVER_URL}/uploads/${req.file.filename}` : undefined;

export async function list(req: Request, res: Response): Promise<void> {
  const result = await bookService.listBooks(listBooksQuerySchema.parse(req.query));
  res.json(result);
}

export async function detail(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const book = await bookService.getBookById(id);
  res.json({ book });
}

export async function listMine(req: Request, res: Response): Promise<void> {
  const books = await bookService.listUserBooks(req.user!.id);
  res.json({ data: books });
}

export async function create(req: Request, res: Response): Promise<void> {
  try {
    const input = createBookSchema.parse({
      ...req.body,
      photoUrl: uploadedPhotoUrl(req) ?? req.body?.photoUrl,
    });
    const book = await bookService.createBook(req.user!.id, {
      name: input.name,
      author: input.author,
      photoUrl: input.photoUrl,
    });
    res.status(201).json({ book });
  } catch (error) {
    await removeUploadedFile(req.file?.filename);
    throw error;
  }
}

export async function update(req: Request, res: Response): Promise<void> {
  try {
    const { id } = idParamSchema.parse(req.params);
    const input = updateBookSchema.parse({
      ...req.body,
      photoUrl: uploadedPhotoUrl(req) ?? req.body?.photoUrl,
    });
    const book = await bookService.updateBook(id, req.user!.id, {
      name: input.name,
      author: input.author,
      photoUrl: input.photoUrl,
    });
    res.json({ book });
  } catch (error) {
    await removeUploadedFile(req.file?.filename);
    throw error;
  }
}

export async function remove(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  await bookService.deleteBook(id, req.user!);
  res.status(204).send();
}
