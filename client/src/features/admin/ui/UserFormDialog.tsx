import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';
import { newPasswordSchema } from '@/shared/lib/passwordSchema';
import type { AdminUser, Role } from '@/entities/user/model/types';
import { useCurrentUser } from '@/entities/session/model/useAuth';
import type { UpdateUserPayload } from '@/entities/user/api/userApi';
import { useCreateUser, useUpdateUser } from '../model/useUserMutations';

interface UserFormDialogProps {
  open: boolean;
  onClose: () => void;
  user?: AdminUser | null;
}

interface Values {
  name: string;
  email: string;
  role: Role;
  password: string;
}

export function UserFormDialog({ open, onClose, user }: UserFormDialogProps) {
  const isEdit = Boolean(user);
  const currentUser = useCurrentUser();
  const isSelf = user?.id === currentUser?.id;
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const mutation = isEdit ? updateUser : createUser;
  const resetMutation = isEdit ? updateUser.reset : createUser.reset;
  const initializedFormKey = useRef<string | null>(null);

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(2, 'Ім’я має містити щонайменше 2 символи'),
        email: z.email('Введіть коректну email-адресу'),
        role: z.enum(['ADMIN', 'USER']),
        password: isEdit
          ? z.union([z.literal(''), newPasswordSchema])
          : newPasswordSchema,
      }),
    [isEdit],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', role: 'USER', password: '' },
  });

  useEffect(() => {
    if (!open) {
      initializedFormKey.current = null;
      return;
    }
    const formKey = user?.id ?? 'new';
    if (initializedFormKey.current === formKey) return;
    initializedFormKey.current = formKey;
    reset({ name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? 'USER', password: '' });
    resetMutation();
  }, [open, user?.id, user?.name, user?.email, user?.role, reset, resetMutation]);

  const onSubmit = handleSubmit((values) => {
    if (isEdit && user) {
      const payload: UpdateUserPayload = isSelf
        ? { name: values.name }
        : { name: values.name, email: values.email, role: values.role };
      if (!isSelf && values.password) payload.password = values.password;
      updateUser.mutate({ id: user.id, payload }, { onSuccess: onClose });
    } else {
      createUser.mutate(
        { name: values.name, email: values.email, role: values.role, password: values.password },
        { onSuccess: onClose },
      );
    }
  });

  return (
    <Dialog open={open} onClose={mutation.isPending ? undefined : onClose} maxWidth="sm" fullWidth>
      <Box component="form" onSubmit={onSubmit} noValidate>
        <DialogTitle>{isEdit ? 'Редагування користувача' : 'Новий користувач'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {mutation.isError && <Alert severity="error">{getErrorMessage(mutation.error)}</Alert>}
            <TextField
              label="Ім’я"
              fullWidth
              {...register('name')}
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
            />
            <TextField
              label="Email"
              type="email"
              fullWidth
              disabled={isSelf}
              {...register('email')}
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
            />
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <TextField select label="Роль" fullWidth disabled={isSelf} {...field}>
                  <MenuItem value="USER">Користувач</MenuItem>
                  <MenuItem value="ADMIN">Адміністратор</MenuItem>
                </TextField>
              )}
            />
            <TextField
              label={isEdit ? 'Новий пароль (необов’язково)' : 'Пароль'}
              type="password"
              fullWidth
              disabled={isSelf}
              autoComplete="new-password"
              {...register('password')}
              error={Boolean(errors.password)}
              helperText={
                errors.password?.message ??
                (isSelf ? 'Власний email і пароль змінюються у профілі' : undefined)
              }
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} color="inherit" disabled={mutation.isPending}>
            Скасувати
          </Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending}>
            {mutation.isPending ? 'Збереження…' : isEdit ? 'Зберегти' : 'Додати користувача'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
