import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBook';

interface BookCoverProps {
  src: string | null;
  alt: string;
  height: number | string;
}

export function BookCover({ src, alt, height }: BookCoverProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <Box
        sx={{
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'action.hover',
          color: 'text.disabled',
        }}
      >
        <MenuBookIcon sx={{ fontSize: 56 }} />
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      sx={{ height, width: '100%', objectFit: 'cover', display: 'block' }}
    />
  );
}
