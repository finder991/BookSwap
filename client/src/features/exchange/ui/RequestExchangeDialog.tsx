import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';
import { useMyBooks } from '@/entities/book/api/bookQueries';
import { useRequestExchange } from '../model/useRequestExchange';

interface RequestExchangeDialogProps {
  open: boolean;
  bookId: string;
  bookName: string;
  onClose: () => void;
  onSent: (emailDelivered: boolean) => void;
}

export function RequestExchangeDialog({
  open,
  bookId,
  bookName,
  onClose,
  onSent,
}: RequestExchangeDialogProps) {
  const requestExchange = useRequestExchange();
  const {
    data: books,
    isLoading: booksLoading,
    isError: booksError,
    error: booksQueryError,
    isFetching: booksFetching,
    refetch: refetchBooks,
  } = useMyBooks({ enabled: open });
  const resetRequest = requestExchange.reset;
  const [message, setMessage] = useState('');
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open && !wasOpen.current) {
      setMessage('');
      setSelectedBookIds([]);
      resetRequest();
    }
    wasOpen.current = open;
  }, [open, resetRequest]);

  useEffect(() => {
    if (!open || !books) return;
    const availableBookIds = new Set(books.map((book) => book.id));
    setSelectedBookIds((current) => current.filter((id) => availableBookIds.has(id)));
  }, [books, open]);

  const toggleBook = (bookId: string) => {
    setSelectedBookIds((current) =>
      current.includes(bookId) ? current.filter((id) => id !== bookId) : [...current, bookId],
    );
  };

  const onSubmit = () => {
    requestExchange.mutate(
      { bookId, offeredBookIds: selectedBookIds, message: message.trim() || undefined },
      {
        onSuccess: ({ emailDelivered }) => {
          onSent(emailDelivered);
          onClose();
        },
      },
    );
  };

  return (
    <Dialog
      open={open}
      onClose={requestExchange.isPending ? undefined : onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Запит на обмін</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <DialogContentText>
            Ми надішлемо власнику книги &laquo;{bookName}&raquo; ваші контактні дані та перелік
            книг, які ви пропонуєте для обміну.
          </DialogContentText>
          {requestExchange.isError && (
            <Alert severity="error">{getErrorMessage(requestExchange.error)}</Alert>
          )}
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Що ви пропонуєте натомість
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Виберіть книги самостійно. Після прийняття обміну всі вибрані книги
              перейдуть власнику цієї книги.
            </Typography>
            {booksLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                <CircularProgress size={24} />
              </Box>
            ) : booksError ? (
              <Alert
                severity="error"
                action={
                  <Button
                    color="inherit"
                    size="small"
                    disabled={booksFetching}
                    onClick={() => void refetchBooks()}
                  >
                    Повторити
                  </Button>
                }
              >
                {getErrorMessage(booksQueryError, 'Не вдалося завантажити ваші книги')}
              </Alert>
            ) : books && books.length > 0 ? (
              <Stack spacing={1}>
                {books.map((book) => (
                  <FormControlLabel
                    key={book.id}
                    control={
                      <Checkbox
                        checked={selectedBookIds.includes(book.id)}
                        onChange={() => toggleBook(book.id)}
                      />
                    }
                    label={
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {book.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {book.author}
                        </Typography>
                      </Box>
                    }
                    sx={{
                      m: 0,
                      px: 1,
                      py: 0.5,
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1.5,
                    }}
                  />
                ))}
              </Stack>
            ) : (
              <Alert severity="warning">Спочатку додайте хоча б одну власну книгу.</Alert>
            )}
          </Box>
          <TextField
            label="Повідомлення (необов’язково)"
            multiline
            minRows={3}
            fullWidth
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit" disabled={requestExchange.isPending}>
          Скасувати
        </Button>
        <Button
          onClick={onSubmit}
          variant="contained"
          disabled={requestExchange.isPending || selectedBookIds.length === 0}
        >
          {requestExchange.isPending ? 'Надсилання…' : 'Надіслати запит'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
