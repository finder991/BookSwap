import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '../../lib/prisma';
import { hashPassword, verifyPassword } from '../../lib/password';
import { signToken } from '../../lib/jwt';
import { badRequest, conflict, forbidden, notFound, unauthorized } from '../../lib/http-error';
import { enqueueMail } from '../../lib/mailer';
import { env } from '../../config/env';
import { toUserDto, type UserDto } from '../users/user.mapper';
import { buildPasswordResetEmail } from './password-reset.email';
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from './auth.schema';

export interface AuthResult {
  token: string;
  user: UserDto;
}

const RESET_TOKEN_BYTES = 32;
const RESET_REQUEST_COOLDOWN_MS = 60_000;
const RESET_RESPONSE_MINIMUM_MS = 400;
const INVALID_RESET_TOKEN_MESSAGE = 'Посилання недійсне або строк його дії минув';
const DUMMY_PASSWORD_HASH = hashPassword('dummy-password-for-timing-equalization');

const hashResetToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw conflict('Обліковий запис із цією email-адресою вже існує');

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      password: await hashPassword(input.password),
    },
  });

  return {
    token: signToken({ sub: user.id, ver: user.tokenVersion }),
    user: toUserDto(user),
  };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const passwordMatches = await verifyPassword(
    input.password,
    user?.password ?? (await DUMMY_PASSWORD_HASH),
  );
  if (!user || !passwordMatches) {
    throw unauthorized('Неправильна email-адреса або пароль');
  }

  return {
    token: signToken({ sub: user.id, ver: user.tokenVersion }),
    user: toUserDto(user),
  };
}

export async function requestPasswordReset(input: ForgotPasswordInput): Promise<void> {
  const startedAt = Date.now();
  const now = new Date();
  const rawToken = randomBytes(RESET_TOKEN_BYTES).toString('base64url');
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(
    now.getTime() + env.PASSWORD_RESET_EXPIRES_MINUTES * 60 * 1000,
  );

  try {
    const user = await prisma.$transaction(async (transaction) => {
      const users = await transaction.$queryRaw<
        Array<{ id: string; name: string; email: string; emailVersion: number }>
      >`SELECT "id", "name", "email", "emailVersion" FROM "users" WHERE "email" = ${input.email} FOR UPDATE`;
      const currentUser = users[0];
      if (!currentUser) return null;

      const existingToken = await transaction.passwordResetToken.findUnique({
        where: { userId: currentUser.id },
        select: { requestedAt: true },
      });
      if (
        existingToken &&
        existingToken.requestedAt.getTime() > now.getTime() - RESET_REQUEST_COOLDOWN_MS
      ) {
        return null;
      }

      await transaction.passwordResetToken.upsert({
        where: { userId: currentUser.id },
        create: {
          userId: currentUser.id,
          tokenHash,
          emailVersion: currentUser.emailVersion,
          expiresAt,
          requestedAt: now,
        },
        update: {
          tokenHash,
          emailVersion: currentUser.emailVersion,
          expiresAt,
          requestedAt: now,
        },
      });
      return currentUser;
    });

    if (user) {
      const resetUrl = `${env.CLIENT_URL}/reset-password#token=${encodeURIComponent(rawToken)}`;
      const email = buildPasswordResetEmail({
        name: user.name,
        resetUrl,
        expiresInMinutes: env.PASSWORD_RESET_EXPIRES_MINUTES,
      });
      enqueueMail({ to: user.email, ...email }, async (error) => {
        await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, tokenHash } });
        const message = error instanceof Error ? error.message : 'невідома помилка';
        console.error(`[відновлення пароля] Не вдалося надіслати лист користувачу ${user.id}: ${message}`);
      });
    }
  } finally {
    const remainingDelay = RESET_RESPONSE_MINIMUM_MS - (Date.now() - startedAt);
    if (remainingDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, remainingDelay));
    }
  }
}

export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  const tokenHash = hashResetToken(input.token);
  const token = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { userId: true, emailVersion: true, expiresAt: true },
  });

  if (!token || token.expiresAt <= new Date()) {
    if (token) {
      await prisma.passwordResetToken.deleteMany({ where: { tokenHash } });
    }
    throw badRequest(INVALID_RESET_TOKEN_MESSAGE);
  }

  const password = await hashPassword(input.password);
  const now = new Date();

  await prisma.$transaction(async (transaction) => {
    const claimed = await transaction.passwordResetToken.deleteMany({
      where: { tokenHash, emailVersion: token.emailVersion, expiresAt: { gt: now } },
    });
    if (claimed.count !== 1) throw badRequest(INVALID_RESET_TOKEN_MESSAGE);

    const updated = await transaction.user.updateMany({
      where: { id: token.userId, emailVersion: token.emailVersion },
      data: { password, tokenVersion: { increment: 1 } },
    });
    if (updated.count !== 1) throw badRequest(INVALID_RESET_TOKEN_MESSAGE);
    await transaction.passwordResetToken.deleteMany({ where: { userId: token.userId } });
  });
}

export async function getCurrentUser(userId: string): Promise<UserDto> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound('Користувача не знайдено');
  return toUserDto(user);
}

export interface UpdateProfileResult {
  user: UserDto;
  sessionInvalidated: boolean;
}

export async function updateProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<UpdateProfileResult> {
  const current = await prisma.user.findUnique({ where: { id: userId } });
  if (!current) throw notFound('Користувача не знайдено');

  const { currentPassword, ...profileData } = input;
  const emailChanged = profileData.email !== undefined && profileData.email !== current.email;
  if (
    emailChanged &&
    (!currentPassword || !(await verifyPassword(currentPassword, current.password)))
  ) {
    throw forbidden('Неправильний поточний пароль');
  }

  const user = await prisma.$transaction(async (transaction) => {
    if (!emailChanged) {
      return transaction.user.update({ where: { id: userId }, data: profileData });
    }

    const updated = await transaction.user.updateMany({
      where: { id: userId, email: current.email, password: current.password },
      data: {
        ...profileData,
        emailVersion: { increment: 1 },
        tokenVersion: { increment: 1 },
      },
    });
    if (updated.count !== 1) {
      throw unauthorized('Дані облікового запису змінилися. Повторіть вхід');
    }
    await transaction.passwordResetToken.deleteMany({ where: { userId } });
    const result = await transaction.user.findUnique({ where: { id: userId } });
    if (!result) throw notFound('Користувача не знайдено');
    return result;
  });

  return { user: toUserDto(user), sessionInvalidated: emailChanged };
}
