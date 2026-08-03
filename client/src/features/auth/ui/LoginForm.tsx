import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, Link, Stack, TextField } from '@mui/material';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';
import { useLogin } from '../model/useAuthMutations';

const schema = z.object({
  email: z.email('Введіть коректну email-адресу'),
  password: z.string().min(1, 'Введіть пароль'),
});

type Values = z.infer<typeof schema>;

export function LoginForm() {
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => login.mutate(values));

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <Stack spacing={2.5}>
        {login.isError && <Alert severity="error">{getErrorMessage(login.error)}</Alert>}
        <TextField
          label="Email"
          type="email"
          fullWidth
          autoComplete="email"
          {...register('email')}
          error={Boolean(errors.email)}
          helperText={errors.email?.message}
        />
        <TextField
          label="Пароль"
          type="password"
          fullWidth
          autoComplete="current-password"
          {...register('password')}
          error={Boolean(errors.password)}
          helperText={errors.password?.message}
        />
        <Link component={RouterLink} to="/forgot-password" sx={{ alignSelf: 'flex-end' }}>
          Забули пароль?
        </Link>
        <Button type="submit" variant="contained" size="large" disabled={login.isPending}>
          {login.isPending ? 'Вхід…' : 'Увійти'}
        </Button>
      </Stack>
    </Box>
  );
}
