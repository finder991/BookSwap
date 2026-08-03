import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import { useSessionStore } from '@/entities/session/model/sessionStore';
import { useLogout } from '@/features/auth/model/useAuthMutations';

const containerStyles = {
  minHeight: '40vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  px: 2,
};

export function SessionRouteLoader() {
  return (
    <Box sx={containerStyles}>
      <CircularProgress aria-label="Перевірка сесії" />
    </Box>
  );
}

export function SessionRouteError() {
  const retry = useSessionStore((state) => state.setStatus);
  const logout = useLogout();

  return (
    <Box sx={containerStyles}>
      <Alert
        severity="warning"
        variant="outlined"
        action={
          <Stack direction="row" spacing={0.5}>
            <Button color="inherit" size="small" onClick={() => retry('checking')}>
              Повторити
            </Button>
            <Button color="inherit" size="small" onClick={logout}>
              Увійти знову
            </Button>
          </Stack>
        }
      >
        Не вдалося перевірити сесію. Перевірте інтернет-з’єднання та повторіть спробу.
      </Alert>
    </Box>
  );
}
