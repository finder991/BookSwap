import { Link as RouterLink } from 'react-router-dom';
import { Card, CardActionArea, CardContent, Typography } from '@mui/material';
import type { Book } from '../model/types';
import { BookCover } from './BookCover';

export function BookCard({ book }: { book: Book }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardActionArea
        component={RouterLink}
        to={`/books/${book.id}`}
        sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
      >
        <BookCover src={book.photoUrl} alt={book.name} height={220} />
        <CardContent sx={{ width: '100%' }}>
          <Typography variant="subtitle1" noWrap title={book.name} sx={{ fontWeight: 600 }}>
            {book.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {book.author}
          </Typography>
          <Typography variant="caption" color="text.disabled">
            Власник: {book.owner.name}
          </Typography>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
