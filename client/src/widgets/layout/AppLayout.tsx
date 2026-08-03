import { Outlet } from 'react-router-dom';
import { Box, Container } from '@mui/material';
import { AppHeader } from './AppHeader';

export function AppLayout() {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppHeader />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Outlet />
      </Container>
    </Box>
  );
}
