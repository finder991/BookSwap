import type { Request, Response } from 'express';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from './auth.schema';
import * as authService from './auth.service';

export async function register(req: Request, res: Response): Promise<void> {
  const result = await authService.register(registerSchema.parse(req.body));
  res.status(201).json(result);
}

export async function login(req: Request, res: Response): Promise<void> {
  const result = await authService.login(loginSchema.parse(req.body));
  res.json(result);
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  await authService.requestPasswordReset(forgotPasswordSchema.parse(req.body));
  res.status(202).json({
    message: 'Якщо обліковий запис існує, ми надіслали посилання для відновлення пароля',
  });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  await authService.resetPassword(resetPasswordSchema.parse(req.body));
  res.json({ message: 'Пароль успішно змінено. Увійдіть із новим паролем' });
}

export async function me(req: Request, res: Response): Promise<void> {
  const user = await authService.getCurrentUser(req.user!.id);
  res.json({ user });
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  const result = await authService.updateProfile(req.user!.id, updateProfileSchema.parse(req.body));
  res.json(result);
}
