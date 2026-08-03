import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  InputAdornment,
  MenuItem,
  Pagination,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { useBooks } from '@/entities/book/api/bookQueries';
import { BookCard } from '@/entities/book/ui/BookCard';
import type { BookSort } from '@/entities/book/model/types';
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';

const PAGE_SIZE = 12;

const SORT_OPTIONS: { value: BookSort; label: string }[] = [
  { value: 'name_asc', label: 'Назва: А–Я' },
  { value: 'name_desc', label: 'Назва: Я–А' },
  { value: 'author_asc', label: 'Автор: А–Я' },
  { value: 'author_desc', label: 'Автор: Я–А' },
  { value: 'newest', label: 'Спочатку нові' },
];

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

export function BooksPage() {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<BookSort>('name_asc');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 400);

  useEffect(() => setPage(1), [debouncedSearch, sort]);

  const { data, isLoading, isError, error } = useBooks({
    search: debouncedSearch,
    sort,
    page,
    limit: PAGE_SIZE,
  });

  useEffect(() => {
    if (!data || data.meta.totalPages < 1 || page <= data.meta.totalPages) return;
    setPage(data.meta.totalPages);
  }, [data, page]);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Каталог книг</Typography>
        <Typography color="text.secondary">Знайдіть наступну книгу та запропонуйте обмін.</Typography>
      </Box>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField
          label="Пошук"
          placeholder="Пошук за назвою або автором"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          fullWidth
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            },
          }}
        />
        <TextField
          select
          label="Сортування"
          value={sort}
          onChange={(event) => setSort(event.target.value as BookSort)}
          sx={{ minWidth: { sm: 200 } }}
        >
          {SORT_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      {isError && <Alert severity="error">{getErrorMessage(error)}</Alert>}

      {isLoading ? (
        <Box sx={gridSx}>
          {Array.from({ length: PAGE_SIZE }).map((_, index) => (
            <Skeleton key={index} variant="rounded" height={330} />
          ))}
        </Box>
      ) : data && data.data.length > 0 ? (
        <>
          <Box sx={gridSx}>
            {data.data.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </Box>
          {data.meta.totalPages > 1 && (
            <Stack sx={{ alignItems: 'center' }}>
              <Pagination
                count={data.meta.totalPages}
                page={page}
                onChange={(_, value) => setPage(value)}
                color="primary"
              />
            </Stack>
          )}
        </>
      ) : (
        <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>
          За вашим запитом книг не знайдено.
        </Typography>
      )}
    </Stack>
  );
}
