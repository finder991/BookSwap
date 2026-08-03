import { useState, type MouseEvent } from 'react';
import { Link as RouterLink, NavLink } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  ListItemIcon,
  Menu,
  MenuItem,
  IconButton,
  Snackbar,
  Tooltip,
  Toolbar,
  Typography,
} from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import { useCurrentUser, useIsAdmin } from '@/entities/session/model/useAuth';
import { useLogout } from '@/features/auth/model/useAuthMutations';
import { useExchangeNotifications } from '@/features/exchange/model/useExchangeNotifications';

const navLinkSx = {
  color: 'text.secondary',
  '&.active': { color: 'primary.main', bgcolor: 'action.hover' },
} as const;

function NavButton({ to, children }: { to: string; children: string }) {
  return (
    <Button component={NavLink} to={to} sx={navLinkSx}>
      {children}
    </Button>
  );
}

export function AppHeader() {
  const user = useCurrentUser();
  const isAdmin = useIsAdmin();
  const {
    pendingRequestCount,
    isLoading: notificationsLoading,
    isSummaryUnavailable,
    hasSyncError,
    notice,
    dismissNotice,
  } = useExchangeNotifications(user?.id);
  const logout = useLogout();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [navAnchorEl, setNavAnchorEl] = useState<HTMLElement | null>(null);

  const openMenu = (event: MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget);
  const closeMenu = () => setAnchorEl(null);
  const openNavMenu = (event: MouseEvent<HTMLElement>) => setNavAnchorEl(event.currentTarget);
  const closeNavMenu = () => setNavAnchorEl(null);

  const notificationLabel = notificationsLoading
    ? 'Синхронізуємо сповіщення про обмін'
    : hasSyncError
      ? 'Не вдалося повністю синхронізувати сповіщення.'
      : `Вхідні запити на обмін: ${pendingRequestCount}`;

  return (
    <>
      <AppBar position="sticky">
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: 1 }}>
          <IconButton component={RouterLink} to="/books" aria-label="BookSwap — каталог книг">
            <MenuBookIcon color="primary" />
          </IconButton>
          <Typography
            variant="h6"
            component={RouterLink}
            to="/books"
            sx={{
              display: { xs: 'none', sm: 'block' },
              textDecoration: 'none',
              color: 'text.primary',
              fontWeight: 800,
              mr: 2,
            }}
          >
            BookSwap
          </Typography>

          <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 0.5, flexGrow: 1 }}>
            <NavButton to="/books">Каталог</NavButton>
            <NavButton to="/me/books">Мої книги</NavButton>
            {isAdmin && <NavButton to="/admin">Адмін</NavButton>}
          </Box>

          <IconButton
            aria-label="Відкрити навігацію"
            aria-controls={navAnchorEl ? 'mobile-navigation-menu' : undefined}
            aria-haspopup="menu"
            aria-expanded={Boolean(navAnchorEl)}
            onClick={openNavMenu}
            sx={{ display: { xs: 'inline-flex', md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ flexGrow: { xs: 1, md: 0 } }} />

          <Menu
            id="mobile-navigation-menu"
            anchorEl={navAnchorEl}
            open={Boolean(navAnchorEl)}
            onClose={closeNavMenu}
          >
            <MenuItem component={RouterLink} to="/books" onClick={closeNavMenu}>
              Каталог
            </MenuItem>
            <MenuItem component={RouterLink} to="/me/books" onClick={closeNavMenu}>
              Мої книги
            </MenuItem>
            {isAdmin && (
              <MenuItem component={RouterLink} to="/admin" onClick={closeNavMenu}>
                Адмін
              </MenuItem>
            )}
          </Menu>

          <Tooltip title={notificationLabel}>
            <IconButton
              component={RouterLink}
              to="/profile#exchange-requests"
              color="inherit"
              aria-label={notificationLabel}
            >
              {notificationsLoading ? (
                <CircularProgress size={22} color="inherit" />
              ) : (
                <Badge
                  badgeContent={isSummaryUnavailable ? undefined : pendingRequestCount}
                  color={isSummaryUnavailable ? 'warning' : 'error'}
                  max={99}
                  variant={isSummaryUnavailable ? 'dot' : 'standard'}
                >
                  <NotificationsOutlinedIcon />
                </Badge>
              )}
            </IconButton>
          </Tooltip>

          <Button
            onClick={openMenu}
            color="inherit"
            aria-controls={anchorEl ? 'profile-menu' : undefined}
            aria-haspopup="menu"
            aria-expanded={Boolean(anchorEl)}
            sx={{ textTransform: 'none', minWidth: { xs: 40, sm: 64 }, px: { xs: 0.5, sm: 1 } }}
          >
            <Avatar src={user?.avatarUrl ?? undefined} sx={{ width: 28, height: 28 }} />
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' }, ml: 1 }}>
              {user?.name}
            </Box>
          </Button>
          <Menu id="profile-menu" anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={closeMenu}>
            <Box sx={{ px: 2, py: 1 }}>
              <Typography variant="subtitle2">{user?.name}</Typography>
              <Typography variant="caption" color="text.secondary">
                {user?.email}
              </Typography>
            </Box>
            <Divider />
            <MenuItem component={RouterLink} to="/profile" onClick={closeMenu}>
              <ListItemIcon>
                <PersonIcon fontSize="small" />
              </ListItemIcon>
              Профіль
            </MenuItem>
            <MenuItem
              onClick={() => {
                closeMenu();
                logout();
              }}
            >
              <ListItemIcon>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              Вийти
            </MenuItem>
          </Menu>
          </Toolbar>
        </Container>
      </AppBar>
      <Snackbar
        key={notice?.id}
        open={Boolean(notice)}
        autoHideDuration={6000}
        onClose={dismissNotice}
        message={notice?.message}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </>
  );
}
