import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { useBook } from '@/entities/book/api/bookQueries';
import { BookCover } from '@/entities/book/ui/BookCover';
import { useCurrentUser, useIsAdmin } from '@/entities/session/model/useAuth';
import { RequestExchangeDialog } from '@/features/exchange/ui/RequestExchangeDialog';
import { BookFormDialog } from '@/features/book/ui/BookFormDialog';
import { useDeleteBook } from '@/features/book/model/useBookMutations';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';

export function BookDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const isAdmin = useIsAdmin();
  const { data: book, isLoading, isError, error } = useBook(id);
  const deleteBook = useDeleteBook();

  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [emailDelivered, setEmailDelivered] = useState<boolean | null>(null);

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !book) {
    return <Alert severity="error">{getErrorMessage(error, 'Книгу не знайдено')}</Alert>;
  }

  const isOwner = user?.id === book.ownerId;
  const canManage = isOwner || isAdmin;

  const handleDelete = () => {
    deleteBook.mutate(book.id, { onSuccess: () => navigate('/books') });
  };

  const openDelete = () => {
    deleteBook.reset();
    setDeleteOpen(true);
  };

  const closeDelete = () => {
    setDeleteOpen(false);
    deleteBook.reset();
  };

  return (
    <Stack spacing={3}>
      <Button
        component={RouterLink}
        to="/books"
        startIcon={<ArrowBackIcon />}
        color="inherit"
        sx={{ alignSelf: 'flex-start' }}
      >
        Назад до каталогу
      </Button>

      <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', md: '320px 1fr' } }}>
        <Box sx={{ borderRadius: 2, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
          <BookCover src={book.photoUrl} alt={book.name} height={420} />
        </Box>

        <Stack spacing={2}>
          <Box>
            <Typography variant="h4">{book.name}</Typography>
            <Typography variant="h6" color="text.secondary">
              {book.author}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Chip label={`Власник: ${book.owner.name}`} />
            <Typography variant="body2" color="text.secondary">
              Додано {new Date(book.createdAt).toLocaleDateString('uk-UA')}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={1.5} sx={{ pt: 1, flexWrap: 'wrap' }}>
            {!isOwner && (
              <Button
                variant="contained"
                startIcon={<SwapHorizIcon />}
                onClick={() => setExchangeOpen(true)}
              >
                Запросити обмін
              </Button>
            )}
            {isOwner && (
              <Button variant="outlined" startIcon={<EditIcon />} onClick={() => setEditOpen(true)}>
                Редагувати
              </Button>
            )}
            {canManage && (
              <Button
                color="error"
                variant="outlined"
                startIcon={<DeleteIcon />}
                onClick={openDelete}
              >
                Видалити
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>

      <RequestExchangeDialog
        open={exchangeOpen}
        bookId={book.id}
        bookName={book.name}
        onClose={() => setExchangeOpen(false)}
        onSent={setEmailDelivered}
      />
      {isOwner && <BookFormDialog open={editOpen} onClose={() => setEditOpen(false)} book={book} />}
      <ConfirmDialog
        open={deleteOpen}
        title="Видалити книгу?"
        description={`Книгу «${book.name}» буде видалено назавжди.`}
        confirmLabel="Видалити"
        loading={deleteBook.isPending}
        error={deleteBook.isError ? getErrorMessage(deleteBook.error) : undefined}
        onConfirm={handleDelete}
        onClose={closeDelete}
      />
      <Snackbar
        open={emailDelivered !== null}
        autoHideDuration={4000}
        onClose={() => setEmailDelivered(null)}
        message={
          emailDelivered
            ? 'Запит створено, лист надіслано власнику'
            : 'Запит створено. Лист не доставлено, але власник побачить сповіщення'
        }
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Stack>
  );
}
