import type { Role } from '../../generated/prisma/enums';

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  createdAt: Date;
}

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  createdAt: Date;
}

export const toUserDto = (user: UserRecord): UserDto => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatarUrl: user.avatarUrl,
  createdAt: user.createdAt,
});

export interface AdminUserDto extends UserDto {
  bookCount: number;
}

export const toAdminUserDto = (user: UserRecord & { _count: { books: number } }): AdminUserDto => ({
  ...toUserDto(user),
  bookCount: user._count.books,
});
