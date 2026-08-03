import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';
import type { Book } from '@/entities/book/model/types';
import { useCreateBook, useUpdateBook } from '../model/useBookMutations';

const schema = z.object({
  name: z.string().trim().min(1, 'Вкажіть назву книги'),
  author: z.string().trim().min(1, 'Вкажіть автора'),
  photoUrl: z.union([z.literal(''), z.url('Введіть коректне посилання')]),
});

type Values = z.infer<typeof schema>;

interface BookFormDialogProps {
  open: boolean;
  onClose: () => void;
  book?: Book | null;
}

export function BookFormDialog({ open, onClose, book }: BookFormDialogProps) {
  const isEdit = Boolean(book);
  const createBook = useCreateBook();
  const updateBook = useUpdateBook();
  const mutation = isEdit ? updateBook : createBook;
  const resetMutation = isEdit ? updateBook.reset : createBook.reset;

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const initializedFormKey = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', author: '', photoUrl: '' },
  });

  useEffect(() => {
    if (!open) {
      initializedFormKey.current = null;
      return;
    }
    const formKey = book?.id ?? 'new';
    if (initializedFormKey.current === formKey) return;
    initializedFormKey.current = formKey;
    reset({ name: book?.name ?? '', author: book?.author ?? '', photoUrl: book?.photoUrl ?? '' });
    setPhotoFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    resetMutation();
  }, [open, book?.id, book?.name, book?.author, book?.photoUrl, reset, resetMutation]);

  const onSelectFile = (event: ChangeEvent<HTMLInputElement>) => {
    setPhotoFile(event.target.files?.[0] ?? null);
  };

  const onSubmit = handleSubmit((values) => {
    const payload = {
      name: values.name,
      author: values.author,
      photoUrl: values.photoUrl || (isEdit && book?.photoUrl ? null : undefined),
      photoFile,
    };

    if (isEdit && book) {
      updateBook.mutate({ id: book.id, values: payload }, { onSuccess: onClose });
    } else {
      createBook.mutate(payload, { onSuccess: onClose });
    }
  });

  return (
    <Dialog open={open} onClose={mutation.isPending ? undefined : onClose} maxWidth="sm" fullWidth>
      <Box component="form" onSubmit={onSubmit} noValidate>
        <DialogTitle>{isEdit ? 'Редагування книги' : 'Нова книга'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {mutation.isError && <Alert severity="error">{getErrorMessage(mutation.error)}</Alert>}
            <TextField
              label="Назва"
              fullWidth
              {...register('name')}
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
            />
            <TextField
              label="Автор"
              fullWidth
              {...register('author')}
              error={Boolean(errors.author)}
              helperText={errors.author?.message}
            />
            <TextField
              label="Посилання на фото"
              fullWidth
              placeholder="https://…"
              disabled={Boolean(photoFile)}
              {...register('photoUrl')}
              error={Boolean(errors.photoUrl)}
              helperText={
                errors.photoUrl?.message ??
                (isEdit
                  ? 'Залиште порожнім, щоб видалити фото, або завантажте новий файл'
                  : 'Вставте посилання або завантажте файл')
              }
            />
            <Box>
              <Button component="label" variant="outlined" startIcon={<UploadFileIcon />}>
                Завантажити зображення
                <input
                  ref={fileInputRef}
                  hidden
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={onSelectFile}
                />
              </Button>
              {photoFile && (
                <Typography variant="body2" sx={{ mt: 1 }}>
                  {photoFile.name}
                  {' · '}
                  <Button
                    size="small"
                    onClick={() => {
                      setPhotoFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                  >
                    прибрати
                  </Button>
                </Typography>
              )}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} color="inherit" disabled={mutation.isPending}>
            Скасувати
          </Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending}>
            {mutation.isPending ? 'Збереження…' : isEdit ? 'Зберегти' : 'Додати книгу'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
