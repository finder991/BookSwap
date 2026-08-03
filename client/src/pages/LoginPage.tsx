import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { Alert, Link, Stack, Typography } from '@mui/material';
import { AuthPageLayout } from '@/features/auth/ui/AuthPageLayout';
import { LoginForm } from '@/features/auth/ui/LoginForm';

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const passwordWasReset = searchParams.get('passwordReset') === 'success';
  const emailWasChanged = searchParams.get('emailChanged') === 'success';

  return (
    <AuthPageLayout
      title="З поверненням!"
      description="Увійдіть, щоб обмінюватися книгами з іншими читачами"
      footer={
        <Typography variant="body2">
          Ще не маєте облікового запису?{' '}
          <Link component={RouterLink} to="/register">Зареєструватися</Link>
        </Typography>
      }
    >
      <Stack spacing={2.5}>
        {passwordWasReset && (
          <Alert severity="success">Пароль змінено. Тепер увійдіть із новим паролем.</Alert>
        )}
        {emailWasChanged && (
          <Alert severity="success">
            Email успішно змінено. Увійдіть ще раз, використовуючи нову адресу.
          </Alert>
        )}
        <LoginForm />
      </Stack>
    </AuthPageLayout>
  );
}
