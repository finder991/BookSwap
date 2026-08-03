import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Alert, Box, Button, Stack, TextField } from '@mui/material';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';
import { useForgotPassword } from '../model/useAuthMutations';

const schema = z.object({ email: z.email('Введіть коректну email-адресу') });
type Values = z.infer<typeof schema>;

export function ForgotPasswordForm() {
  const forgotPassword = useForgotPassword();
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit((values) => forgotPassword.mutate(values));

  const useAnotherEmail = () => {
    forgotPassword.reset();
    reset({ email: '' });
  };

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <Stack spacing={2.5}>
        {forgotPassword.isError && (
          <Alert severity="error">{getErrorMessage(forgotPassword.error)}</Alert>
        )}
        {forgotPassword.isSuccess && (
          <Alert
            severity="success"
            action={
              <Button color="inherit" size="small" onClick={useAnotherEmail}>
                Інша адреса
              </Button>
            }
          >
            {forgotPassword.data.message}
          </Alert>
        )}
        <TextField
          label="Email"
          type="email"
          fullWidth
          autoComplete="email"
          disabled={forgotPassword.isSuccess}
          {...register('email')}
          error={Boolean(errors.email)}
          helperText={errors.email?.message}
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={forgotPassword.isPending || forgotPassword.isSuccess}
        >
          {forgotPassword.isPending ? 'Надсилання…' : 'Надіслати посилання'}
        </Button>
      </Stack>
    </Box>
  );
}
