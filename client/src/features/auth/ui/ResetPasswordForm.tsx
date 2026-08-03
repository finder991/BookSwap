import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { newPasswordSchema } from '@/shared/lib/passwordSchema';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Stack, TextField } from '@mui/material';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';
import { useResetPassword } from '../model/useAuthMutations';

const schema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, 'Повторіть пароль'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Паролі не збігаються',
  });

type Values = z.infer<typeof schema>;

export function ResetPasswordForm({ token }: { token: string }) {
  const navigate = useNavigate();
  const resetPassword = useResetPassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(({ password }) => {
    resetPassword.mutate(
      { token, password },
      { onSuccess: () => navigate('/login?passwordReset=success', { replace: true }) },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <Stack spacing={2.5}>
        {resetPassword.isError && (
          <Alert severity="error">{getErrorMessage(resetPassword.error)}</Alert>
        )}
        <TextField
          label="Новий пароль"
          type="password"
          fullWidth
          autoComplete="new-password"
          {...register('password')}
          error={Boolean(errors.password)}
          helperText={errors.password?.message}
        />
        <TextField
          label="Повторіть пароль"
          type="password"
          fullWidth
          autoComplete="new-password"
          {...register('confirmPassword')}
          error={Boolean(errors.confirmPassword)}
          helperText={errors.confirmPassword?.message}
        />
        <Button type="submit" variant="contained" size="large" disabled={resetPassword.isPending}>
          {resetPassword.isPending ? 'Збереження…' : 'Змінити пароль'}
        </Button>
      </Stack>
    </Box>
  );
}
