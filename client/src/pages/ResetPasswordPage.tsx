import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, Stack } from '@mui/material';
import { AuthPageLayout } from '@/features/auth/ui/AuthPageLayout';
import { ResetPasswordForm } from '@/features/auth/ui/ResetPasswordForm';

export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [token] = useState(
    () => new URLSearchParams(location.hash.slice(1)).get('token') ?? '',
  );

  useEffect(() => {
    if (!location.hash) return;
    void navigate({ pathname: location.pathname, search: location.search }, { replace: true });
  }, [location.hash, location.pathname, location.search, navigate]);

  return (
    <AuthPageLayout
      title="Новий пароль"
      description="Встановіть новий пароль для свого облікового запису"
    >
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <Stack spacing={2}>
          <Alert severity="error">Посилання для відновлення пароля некоректне.</Alert>
          <Button component={RouterLink} to="/forgot-password" variant="contained">
            Запросити нове посилання
          </Button>
        </Stack>
      )}
    </AuthPageLayout>
  );
}
