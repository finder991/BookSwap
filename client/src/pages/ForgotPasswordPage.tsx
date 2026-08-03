import { Link as RouterLink } from 'react-router-dom';
import { Link, Typography } from '@mui/material';
import { AuthPageLayout } from '@/features/auth/ui/AuthPageLayout';
import { ForgotPasswordForm } from '@/features/auth/ui/ForgotPasswordForm';

export function ForgotPasswordPage() {
  return (
    <AuthPageLayout
      title="Відновлення пароля"
      description="Вкажіть email, і ми надішлемо захищене посилання для зміни пароля"
      footer={
        <Typography variant="body2">
          Згадали пароль? <Link component={RouterLink} to="/login">Увійти</Link>
        </Typography>
      }
    >
      <ForgotPasswordForm />
    </AuthPageLayout>
  );
}
