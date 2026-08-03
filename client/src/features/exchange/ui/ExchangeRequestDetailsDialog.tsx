import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import CloseIcon from '@mui/icons-material/Close';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import {
  exchangeDecisionStatusMeta,
  type ExchangeDecisionStatus,
  type IncomingExchangeRequest,
} from '@/entities/exchange/model/types';
import { BookCover } from '@/entities/book/ui/BookCover';
import { useExchangeDecision } from '@/features/exchange/model/useExchangeDecision';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';

interface ExchangeRequestDetailsDialogProps {
  request: IncomingExchangeRequest | null;
  onClose: () => void;
  onUpdated: (request: IncomingExchangeRequest) => void;
}

type ExchangeBook = IncomingExchangeRequest['book'];
type DialogStep = 'details' | 'confirmAccept' | 'confirmReject';

function ExchangeBookCard({
  book,
  link,
  onLinkClick,
}: {
  book: ExchangeBook;
  link?: string;
  onLinkClick?: () => void;
}) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: 'center',
        minHeight: 92,
        p: 1,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
      }}
    >
      <Box sx={{ width: 52, flexShrink: 0, overflow: 'hidden', borderRadius: 1 }}>
        <BookCover src={book.photoUrl} alt={book.name} height={72} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="subtitle2">
          {link ? (
            <Link component={RouterLink} to={link} onClick={onLinkClick}>
              {book.name}
            </Link>
          ) : (
            book.name
          )}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {book.author}
        </Typography>
      </Box>
    </Stack>
  );
}

function ExchangeDirection({
  request,
  onTargetBookClick,
}: {
  request: IncomingExchangeRequest;
  onTargetBookClick?: () => void;
}) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) 40px minmax(0, 1fr)' },
        gap: 1.5,
        alignItems: 'center',
      }}
    >
      <Box>
        <Typography variant="overline" color="text.secondary">
          {request.requester.name} віддає
        </Typography>
        <Stack spacing={1}>
          {request.offeredBooks.map((book) => (
            <ExchangeBookCard key={book.id} book={book} />
          ))}
        </Stack>
        <Typography
          variant="caption"
          color="success.main"
          sx={{ display: 'block', mt: 0.75, fontWeight: 700 }}
        >
          Ви отримуєте
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'center', color: 'primary.main' }}>
        <SwapHorizIcon sx={{ fontSize: 32, transform: { xs: 'rotate(90deg)', sm: 'none' } }} />
      </Box>

      <Box>
        <Typography variant="overline" color="text.secondary">
          Ви віддаєте
        </Typography>
        <ExchangeBookCard
          book={request.book}
          link={request.book.id ? `/books/${request.book.id}` : undefined}
          onLinkClick={onTargetBookClick}
        />
        <Typography
          variant="caption"
          color="primary.main"
          sx={{ display: 'block', mt: 0.75, fontWeight: 700 }}
        >
          {request.requester.name} отримує
        </Typography>
      </Box>
    </Box>
  );
}

export function ExchangeRequestDetailsDialog({
  request,
  onClose,
  onUpdated,
}: ExchangeRequestDetailsDialogProps) {
  const decision = useExchangeDecision();
  const resetDecision = decision.reset;
  const [step, setStep] = useState<DialogStep>('details');

  useEffect(() => {
    setStep('details');
    resetDecision();
  }, [request?.id, resetDecision]);

  useEffect(() => {
    if (request && request.decisionStatus !== 'PENDING') setStep('details');
  }, [request]);

  const submitDecision = (value: Exclude<ExchangeDecisionStatus, 'PENDING'>) => {
    if (!request) return;
    decision.mutate(
      { requestId: request.id, decision: value },
      {
        onSuccess: (updatedRequest) => {
          setStep('details');
          onUpdated(updatedRequest);
        },
      },
    );
  };

  const status = request ? exchangeDecisionStatusMeta[request.decisionStatus] : null;
  const returnToDetails = () => {
    resetDecision();
    setStep('details');
  };
  const openConfirmation = (nextStep: Exclude<DialogStep, 'details'>) => {
    resetDecision();
    setStep(nextStep);
  };
  const handleClose = () => {
    if (decision.isPending) return;
    if (step === 'details') {
      onClose();
      return;
    }
    returnToDetails();
  };

  return (
    <Dialog
      open={Boolean(request)}
      onClose={decision.isPending ? undefined : handleClose}
      maxWidth="sm"
      fullWidth
    >
      {request && status && (
        step === 'details' ? (
          <>
            <DialogTitle>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Typography variant="h5" component="span">Докладніше про обмін</Typography>
                <Chip label={status.label} color={status.color} size="small" />
                <IconButton
                  aria-label="Закрити"
                  onClick={onClose}
                  disabled={decision.isPending}
                  sx={{ ml: 'auto' }}
                >
                  <CloseIcon />
                </IconButton>
              </Stack>
            </DialogTitle>
            <DialogContent>
              <Stack spacing={2.5}>
                {decision.isError && (
                  <Alert severity="error">{getErrorMessage(decision.error)}</Alert>
                )}

                {request.decisionStatus === 'ACCEPTED' && (
                  <Alert severity="success">
                    Ви прийняли пропозицію. Напишіть користувачу, щоб домовитися про передачу книг.
                  </Alert>
                )}

                {request.decisionStatus === 'REJECTED' && (
                  <Alert severity="info">Ви відхилили цю пропозицію.</Alert>
                )}

                {request.decisionStatus === 'PENDING' && (
                  <Alert severity="warning">
                    Після прийняття ваша книга перейде цьому користувачу, а запропоновані книги — вам.
                  </Alert>
                )}

                <Box>
                  <Typography variant="overline" color="text.secondary">Користувач</Typography>
                  <Typography variant="h6">{request.requester.name}</Typography>
                  <Link href={`mailto:${request.requester.email}`}>{request.requester.email}</Link>
                </Box>

                <Divider />

                <ExchangeDirection request={request} onTargetBookClick={onClose} />

                {request.message && (
                  <Box>
                    <Typography variant="overline" color="text.secondary">Повідомлення</Typography>
                    <Typography sx={{ whiteSpace: 'pre-wrap' }}>{request.message}</Typography>
                  </Box>
                )}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap' }}>
              {request.decisionStatus === 'PENDING' && (
                <>
                  <Button
                    color="error"
                    variant="outlined"
                    startIcon={<CloseIcon />}
                    onClick={() => openConfirmation('confirmReject')}
                  >
                    Відхилити
                  </Button>
                  <Button
                    color="success"
                    variant="contained"
                    startIcon={<CheckCircleOutlineIcon />}
                    onClick={() => openConfirmation('confirmAccept')}
                  >
                    Прийняти та обміняти
                  </Button>
                </>
              )}
              <Button
                component="a"
                href={`mailto:${request.requester.email}?subject=${encodeURIComponent(`Обмін книги «${request.book.name}»`)}`}
                variant={request.decisionStatus === 'PENDING' ? 'outlined' : 'contained'}
                startIcon={<EmailOutlinedIcon />}
              >
                Написати
              </Button>
            </DialogActions>
          </>
        ) : (
          <>
            <DialogTitle>
              {step === 'confirmAccept' ? 'Підтвердити обмін?' : 'Відхилити пропозицію?'}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={2.5} sx={{ pt: 0.5 }}>
                <Alert severity={step === 'confirmAccept' ? 'warning' : 'error'}>
                  {step === 'confirmAccept'
                    ? 'Після підтвердження власники всіх показаних книг зміняться одразу. Скасувати цю дію автоматично буде неможливо.'
                    : `Пропозицію від ${request.requester.name} буде остаточно відхилено. Повернути її у стан очікування буде неможливо, а книги не змінять власників.`}
                </Alert>
                {decision.isError && (
                  <Alert severity="error">{getErrorMessage(decision.error)}</Alert>
                )}
                {step === 'confirmAccept' && <ExchangeDirection request={request} />}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button color="inherit" disabled={decision.isPending} onClick={returnToDetails}>
                Повернутися
              </Button>
              <Button
                color={step === 'confirmAccept' ? 'success' : 'error'}
                variant="contained"
                startIcon={step === 'confirmAccept' ? <CheckCircleOutlineIcon /> : <CloseIcon />}
                disabled={decision.isPending}
                onClick={() =>
                  submitDecision(step === 'confirmAccept' ? 'ACCEPTED' : 'REJECTED')
                }
              >
                {decision.isPending
                  ? step === 'confirmAccept'
                    ? 'Обмінюємо…'
                    : 'Відхиляємо…'
                  : step === 'confirmAccept'
                    ? 'Підтвердити обмін'
                    : 'Підтвердити відхилення'}
              </Button>
            </DialogActions>
          </>
        )
      )}
    </Dialog>
  );
}
