import { Link as RouterLink } from 'react-router-dom';
import { Link, Typography } from '@mui/material';
import { AuthPageLayout } from '@/features/auth/ui/AuthPageLayout';
import { RegisterForm } from '@/features/auth/ui/RegisterForm';

export function RegisterPage() {
  return (
    <AuthPageLayout
      title="Створення облікового запису"
      description="Діліться книгами та знаходьте нові"
      footer={
        <Typography variant="body2">
          Уже маєте обліковий запис?{' '}
          <Link component={RouterLink} to="/login">Увійти</Link>
        </Typography>
      }
    >
      <RegisterForm />
    </AuthPageLayout>
  );
}
