import { Router } from 'express';
import * as authController from './auth.controller';
import { authenticate } from '../../middleware/authenticate';
import {
  authAccountRateLimiter,
  authRateLimiter,
  passwordResetAccountRateLimiter,
  passwordResetConfirmRateLimiter,
  passwordResetRequestRateLimiter,
} from '../../middleware/rate-limit';

const router = Router();

router.post('/register', authRateLimiter, authAccountRateLimiter, authController.register);
router.post('/login', authRateLimiter, authAccountRateLimiter, authController.login);
router.post(
  '/forgot-password',
  passwordResetRequestRateLimiter,
  passwordResetAccountRateLimiter,
  authController.forgotPassword,
);
router.post('/reset-password', passwordResetConfirmRateLimiter, authController.resetPassword);
router.get('/me', authenticate, authController.me);
router.patch('/me', authenticate, authController.updateMe);

export default router;
