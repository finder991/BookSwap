import { prisma } from '../../lib/prisma';
import { Prisma } from '../../generated/prisma/client';
import { hashPassword } from '../../lib/password';
import { badRequest, conflict, notFound } from '../../lib/http-error';
import { removeUploadedPhotosIfUnreferenced } from '../../lib/upload-cleanup';
import { toAdminUserDto, type AdminUserDto } from './user.mapper';
import type { CreateUserInput, UpdateUserInput } from './user.schema';

const withBookCount = { _count: { select: { books: true } } } satisfies Prisma.UserInclude;
const ADMIN_ROLE_LOCK = 1_941_743_717;

export async function listUsers(): Promise<AdminUserDto[]> {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    include: withBookCount,
  });
  return users.map(toAdminUserDto);
}

export async function createUser(input: CreateUserInput): Promise<AdminUserDto> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw conflict('Обліковий запис із цією email-адресою вже існує');

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      role: input.role,
      password: await hashPassword(input.password),
    },
    include: withBookCount,
  });
  return toAdminUserDto(user);
}

export async function updateUser(
  id: string,
  input: UpdateUserInput,
  actorId: string,
): Promise<AdminUserDto> {
  const password = input.password ? await hashPassword(input.password) : undefined;
  const updated = await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT pg_advisory_xact_lock(${ADMIN_ROLE_LOCK})`;
    const current = await transaction.user.findUnique({ where: { id } });
    if (!current) throw notFound('Користувача не знайдено');

    const emailChanged = input.email !== undefined && input.email !== current.email;
    const roleChanged = input.role !== undefined && input.role !== current.role;
    if (id === actorId && roleChanged) {
      throw badRequest('Не можна змінити власну роль');
    }
    if (id === actorId && (emailChanged || password)) {
      throw badRequest('Власні email і пароль змінюйте через профіль або відновлення пароля');
    }
    if (current.role === 'ADMIN' && input.role === 'USER') {
      const adminCount = await transaction.user.count({ where: { role: 'ADMIN' } });
      if (adminCount <= 1) {
        throw badRequest('У системі має залишитися щонайменше один адміністратор');
      }
    }

    const invalidatesSession = Boolean(password) || emailChanged;
    const data: Prisma.UserUpdateInput = {
      name: input.name,
      email: input.email,
      role: input.role,
      password,
      tokenVersion: invalidatesSession ? { increment: 1 } : undefined,
      emailVersion: emailChanged ? { increment: 1 } : undefined,
    };
    const result = await transaction.user.update({ where: { id }, data, include: withBookCount });
    if (invalidatesSession) {
      await transaction.passwordResetToken.deleteMany({ where: { userId: id } });
    }
    return result;
  });
  return toAdminUserDto(updated);
}

export async function deleteUser(id: string, actorId: string): Promise<void> {
  if (id === actorId) throw badRequest('Не можна видалити власний обліковий запис');

  const photoUrls = await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT pg_advisory_xact_lock(${ADMIN_ROLE_LOCK})`;
    const user = await transaction.user.findUnique({
      where: { id },
      include: { books: { select: { photoUrl: true } } },
    });
    if (!user) throw notFound('Користувача не знайдено');
    if (user.role === 'ADMIN') {
      const adminCount = await transaction.user.count({ where: { role: 'ADMIN' } });
      if (adminCount <= 1) {
        throw badRequest('Не можна видалити останнього адміністратора');
      }
    }

    await transaction.user.delete({ where: { id } });
    return user.books.flatMap((book) => (book.photoUrl ? [book.photoUrl] : []));
  });

  await removeUploadedPhotosIfUnreferenced(photoUrls);
}
