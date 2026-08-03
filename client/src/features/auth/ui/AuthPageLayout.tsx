import type { ReactNode } from 'react';
import { Box, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBook';

interface AuthPageLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthPageLayout({ title, description, children, footer }: AuthPageLayoutProps) {
  return (
    <Box
      sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', bgcolor: 'background.default' }}
    >
      <Container maxWidth="xs">
        <Stack spacing={1} sx={{ mb: 3, alignItems: 'center', textAlign: 'center' }}>
          <MenuBookIcon color="primary" sx={{ fontSize: 40 }} />
          <Typography variant="h5">{title}</Typography>
          <Typography variant="body2" color="text.secondary">{description}</Typography>
        </Stack>
        <Card>
          <CardContent sx={{ p: 4 }}>{children}</CardContent>
        </Card>
        {footer && <Box sx={{ mt: 2, textAlign: 'center' }}>{footer}</Box>}
      </Container>
    </Box>
  );
}
