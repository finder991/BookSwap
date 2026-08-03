import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Stack, Typography } from '@mui/material';

export function NotFoundPage() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Stack spacing={2} sx={{ alignItems: 'center' }}>
        <Typography variant="h2" sx={{ fontWeight: 800 }}>
          404
        </Typography>
        <Typography color="text.secondary">Сторінку не знайдено.</Typography>
        <Button component={RouterLink} to="/books" variant="contained">
          До каталогу книг
        </Button>
      </Stack>
    </Box>
  );
}
