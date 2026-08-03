import { useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';
import type { User } from '@/entities/user/model/types';
import type { UpdateProfilePayload } from '@/entities/session/api/authApi';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';
import { useUpdateProfile } from '../model/useUpdateProfile';

interface Values {
  name: string;
  email: string;
  avatarUrl: string;
  currentPassword: string;
}

interface ProfileFormDialogProps {
  open: boolean;
  user: User;
  onClose: () => void;
}

export function ProfileFormDialog({ open, user, onClose }: ProfileFormDialogProps) {
  const navigate = useNavigate();
  const updateProfile = useUpdateProfile();
  const resetMutation = updateProfile.reset;
  const initializedUserId = useRef<string | null>(null);
  const schema = useMemo(
    () =>
      z
        .object({
          name: z.string().trim().min(2, 'Ім’я має містити щонайменше 2 символи').max(80),
          email: z.email('Введіть коректну email-адресу'),
          avatarUrl: z.union([z.literal(''), z.url('Введіть коректне посилання')]),
          currentPassword: z.string().max(100),
        })
        .superRefine((values, context) => {
          const emailChanged = values.email.trim().toLowerCase() !== user.email.toLowerCase();
          if (emailChanged && !values.currentPassword) {
            context.addIssue({
              code: 'custom',
              path: ['currentPassword'],
              message: 'Введіть поточний пароль для зміни email',
            });
          }
        }),
    [user.email],
  );
  const {
    register,
    reset,
    handleSubmit,
    clearErrors,
    setError,
    watch,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl ?? '',
      currentPassword: '',
    },
  });
  const [name, email, avatarUrl] = watch(['name', 'email', 'avatarUrl']);
  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedAvatarUrl = avatarUrl.trim();
  const emailChanged = normalizedEmail !== user.email.toLowerCase();
  const nameChanged = normalizedName !== user.name;
  const avatarChanged = normalizedAvatarUrl !== (user.avatarUrl ?? '');
  const hasChanges = nameChanged || emailChanged || avatarChanged;

  useEffect(() => {
    if (!emailChanged) clearErrors('currentPassword');
  }, [clearErrors, emailChanged]);

  useEffect(() => {
    if (!open) {
      initializedUserId.current = null;
      return;
    }
    if (initializedUserId.current === user.id) return;
    initializedUserId.current = user.id;
    reset({
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl ?? '',
      currentPassword: '',
    });
    resetMutation();
  }, [open, reset, resetMutation, user.id, user.name, user.email, user.avatarUrl]);

  const onSubmit = handleSubmit(async (values) => {
    const submittedName = values.name.trim();
    const submittedEmail = values.email.trim().toLowerCase();
    const submittedAvatarUrl = values.avatarUrl.trim();
    const submittedEmailChanged = submittedEmail !== user.email.toLowerCase();
    const payload: UpdateProfilePayload = {
      ...(submittedName !== user.name ? { name: submittedName } : {}),
      ...(submittedEmailChanged ? { email: submittedEmail } : {}),
      ...(submittedAvatarUrl !== (user.avatarUrl ?? '')
        ? { avatarUrl: submittedAvatarUrl || null }
        : {}),
      ...(submittedEmailChanged ? { currentPassword: values.currentPassword } : {}),
    };

    if (!hasChanges) return;

    try {
      const result = await updateProfile.mutateAsync(payload);
      if (result.sessionInvalidated) {
        navigate('/login?emailChanged=success', { replace: true });
        return;
      }
      onClose();
    } catch (error) {
      if (submittedEmailChanged && axios.isAxiosError(error) && error.response?.status === 403) {
        setError('currentPassword', {
          type: 'server',
          message: getErrorMessage(error, 'Неправильний поточний пароль'),
        });
      }
    }
  });

  return (
    <Dialog
      open={open}
      onClose={updateProfile.isPending ? undefined : onClose}
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>Редагування профілю</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {updateProfile.isError && errors.currentPassword?.type !== 'server' && (
              <Alert severity="error">{getErrorMessage(updateProfile.error)}</Alert>
            )}
            <TextField
              label="Ім’я"
              autoComplete="name"
              {...register('name')}
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
            />
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              {...register('email')}
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
            />
            {emailChanged && (
              <TextField
                label="Поточний пароль"
                type="password"
                autoComplete="current-password"
                {...register('currentPassword')}
                error={Boolean(errors.currentPassword)}
                helperText={
                  errors.currentPassword?.message ??
                  'Потрібен лише для підтвердження зміни email'
                }
              />
            )}
            <TextField
              label="Посилання на аватар"
              placeholder="https://example.com/avatar.jpg"
              {...register('avatarUrl')}
              error={Boolean(errors.avatarUrl)}
              helperText={errors.avatarUrl?.message ?? 'Залиште порожнім, щоб видалити аватар'}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={onClose} disabled={updateProfile.isPending}>
            Скасувати
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={updateProfile.isPending || !hasChanges}
          >
            {updateProfile.isPending ? 'Збереження…' : 'Зберегти'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
