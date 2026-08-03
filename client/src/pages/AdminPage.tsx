import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { useUsers } from '@/entities/user/api/userQueries';
import type { AdminUser } from '@/entities/user/model/types';
import { useCurrentUser } from '@/entities/session/model/useAuth';
import { UserFormDialog } from '@/features/admin/ui/UserFormDialog';
import { useDeleteUser } from '@/features/admin/model/useUserMutations';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';

export function AdminPage() {
  const currentUser = useCurrentUser();
  const { data: users, isLoading, isError, error } = useUsers();
  const deleteUser = useDeleteUser();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState<AdminUser | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (user: AdminUser) => {
    setEditing(user);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (deleting) deleteUser.mutate(deleting.id, { onSuccess: () => setDeleting(null) });
  };

  const openDelete = (user: AdminUser) => {
    deleteUser.reset();
    setDeleting(user);
  };

  const closeDelete = () => {
    setDeleting(null);
    deleteUser.reset();
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}
      >
        <Box>
          <Typography variant="h4">Користувачі</Typography>
          <Typography color="text.secondary">Керуйте обліковими записами та ролями.</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          Додати користувача
        </Button>
      </Stack>

      {isError && <Alert severity="error">{getErrorMessage(error)}</Alert>}

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Ім’я</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Роль</TableCell>
                <TableCell align="right">Книги</TableCell>
                <TableCell>Дата реєстрації</TableCell>
                <TableCell align="right">Дії</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users?.map((user) => (
                <TableRow key={user.id} hover>
                  <TableCell>{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={user.role === 'ADMIN' ? 'Адміністратор' : 'Користувач'}
                      color={user.role === 'ADMIN' ? 'primary' : 'default'}
                    />
                  </TableCell>
                  <TableCell align="right">{user.bookCount}</TableCell>
                  <TableCell>{new Date(user.createdAt).toLocaleDateString('uk-UA')}</TableCell>
                  <TableCell align="right">
                    <IconButton aria-label="Редагувати" onClick={() => openEdit(user)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      aria-label="Видалити"
                      color="error"
                      disabled={user.id === currentUser?.id}
                      onClick={() => openDelete(user)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <UserFormDialog open={formOpen} onClose={() => setFormOpen(false)} user={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Видалити користувача?"
        description={
          deleting ? `${deleting.name} і всі його книги будуть видалені.` : undefined
        }
        confirmLabel="Видалити"
        loading={deleteUser.isPending}
        error={deleteUser.isError ? getErrorMessage(deleteUser.error) : undefined}
        onConfirm={confirmDelete}
        onClose={closeDelete}
      />
    </Stack>
  );
}
