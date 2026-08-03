import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  IconButton,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { useMyBooks } from '@/entities/book/api/bookQueries';
import { BookCover } from '@/entities/book/ui/BookCover';
import type { Book } from '@/entities/book/model/types';
import { BookFormDialog } from '@/features/book/ui/BookFormDialog';
import { useDeleteBook } from '@/features/book/model/useBookMutations';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';

const gridSx = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: {
    xs: '1fr',
    sm: 'repeat(2, 1fr)',
    md: 'repeat(3, 1fr)',
    lg: 'repeat(4, 1fr)',
  },
} as const;

export function MyBooksPage() {
  const { data: books, isLoading, isError, error } = useMyBooks();
  const deleteBook = useDeleteBook();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Book | null>(null);
  const [deleting, setDeleting] = useState<Book | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (book: Book) => {
    setEditing(book);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (deleting) deleteBook.mutate(deleting.id, { onSuccess: () => setDeleting(null) });
  };

  const openDelete = (book: Book) => {
    deleteBook.reset();
    setDeleting(book);
  };

  const closeDelete = () => {
    setDeleting(null);
    deleteBook.reset();
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}
      >
        <Box>
          <Typography variant="h4">Мої книги</Typography>
          <Typography color="text.secondary">Керуйте книгами, які пропонуєте для обміну.</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          Додати книгу
        </Button>
      </Stack>

      {isError && <Alert severity="error">{getErrorMessage(error)}</Alert>}

      {isLoading ? (
        <Box sx={gridSx}>
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} variant="rounded" height={300} />
          ))}
        </Box>
      ) : books && books.length > 0 ? (
        <Box sx={gridSx}>
          {books.map((book) => (
            <Card key={book.id} sx={{ display: 'flex', flexDirection: 'column' }}>
              <BookCover src={book.photoUrl} alt={book.name} height={200} />
              <CardContent sx={{ flexGrow: 1 }}>
                <Typography variant="subtitle1" noWrap title={book.name} sx={{ fontWeight: 600 }}>
                  {book.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" noWrap>
                  {book.author}
                </Typography>
              </CardContent>
              <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
                <Button size="small" component={RouterLink} to={`/books/${book.id}`}>
                  Переглянути
                </Button>
                <Box>
                  <IconButton aria-label="Редагувати" onClick={() => openEdit(book)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton aria-label="Видалити" color="error" onClick={() => openDelete(book)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>
              </CardActions>
            </Card>
          ))}
        </Box>
      ) : (
        <Stack spacing={2} sx={{ py: 8, alignItems: 'center' }}>
          <Typography color="text.secondary">Ви ще не додали жодної книги.</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Додати першу книгу
          </Button>
        </Stack>
      )}

      <BookFormDialog open={formOpen} onClose={() => setFormOpen(false)} book={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Видалити книгу?"
        description={deleting ? `Книгу «${deleting.name}» буде видалено назавжди.` : undefined}
        confirmLabel="Видалити"
        loading={deleteBook.isPending}
        error={deleteBook.isError ? getErrorMessage(deleteBook.error) : undefined}
        onConfirm={confirmDelete}
        onClose={closeDelete}
      />
    </Stack>
  );
}
