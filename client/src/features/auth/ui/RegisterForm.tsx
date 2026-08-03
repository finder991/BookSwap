import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { newPasswordSchema } from '@/shared/lib/passwordSchema';
import { Alert, Box, Button, Stack, TextField } from '@mui/material';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';
import { useRegister } from '../model/useAuthMutations';

const schema = z.object({
  name: z.string().trim().min(2, 'Ім’я має містити щонайменше 2 символи'),
  email: z.email('Введіть коректну email-адресу'),
  password: newPasswordSchema,
});

type Values = z.infer<typeof schema>;

export function RegisterForm() {
  const registerUser = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => registerUser.mutate(values));

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <Stack spacing={2.5}>
        {registerUser.isError && <Alert severity="error">{getErrorMessage(registerUser.error)}</Alert>}
        <TextField
          label="Ім’я"
          fullWidth
          autoComplete="name"
          {...register('name')}
          error={Boolean(errors.name)}
          helperText={errors.name?.message}
        />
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
          autoComplete="new-password"
          {...register('password')}
          error={Boolean(errors.password)}
          helperText={errors.password?.message}
        />
        <Button type="submit" variant="contained" size="large" disabled={registerUser.isPending}>
          {registerUser.isPending ? 'Створення…' : 'Створити обліковий запис'}
        </Button>
      </Stack>
    </Box>
  );
}
