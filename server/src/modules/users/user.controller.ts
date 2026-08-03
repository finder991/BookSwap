import type { Request, Response } from 'express';
import { idParamSchema } from '../../lib/fields';
import { createUserSchema, updateUserSchema } from './user.schema';
import * as userService from './user.service';

export async function list(_req: Request, res: Response): Promise<void> {
  const data = await userService.listUsers();
  res.json({ data });
}

export async function create(req: Request, res: Response): Promise<void> {
  const user = await userService.createUser(createUserSchema.parse(req.body));
  res.status(201).json({ user });
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const user = await userService.updateUser(id, updateUserSchema.parse(req.body), req.user!.id);
  res.json({ user });
}

export async function remove(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  await userService.deleteUser(id, req.user!.id);
  res.status(204).send();
}
