import { useEffect, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { Link as RouterLink } from 'react-router-dom';
import { useCurrentUser } from '@/entities/session/model/useAuth';
import { useMyBooks } from '@/entities/book/api/bookQueries';
import {
  useIncomingRequests,
  useOutgoingRequests,
} from '@/entities/exchange/api/exchangeQueries';
import { getErrorMessage } from '@/shared/lib/getErrorMessage';
import { ProfileFormDialog } from '@/features/profile/ui/ProfileFormDialog';
import { ExchangeRequestDetailsDialog } from '@/features/exchange/ui/ExchangeRequestDetailsDialog';
import {
  exchangeDecisionStatusMeta,
  type IncomingExchangeRequest,
} from '@/entities/exchange/model/types';

export function ProfilePage() {
  const user = useCurrentUser();
  const [editOpen, setEditOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<IncomingExchangeRequest | null>(null);
  const [showAllOutgoing, setShowAllOutgoing] = useState(false);
  const {
    data: books,
    isLoading: booksLoading,
    isError: booksError,
    error: booksQueryError,
  } = useMyBooks();
  const { data: requests, isLoading, isError, error } = useIncomingRequests(user?.id);
  const {
    data: outgoingRequests,
    isLoading: outgoingLoading,
    isError: outgoingError,
    error: outgoingQueryError,
  } = useOutgoingRequests(user?.id);
  const visibleOutgoingRequests = showAllOutgoing
    ? outgoingRequests
    : outgoingRequests?.slice(0, 3);

  useEffect(() => {
    if (!requests) return;
    setSelectedRequest((current) =>
      current ? (requests.find((request) => request.id === current.id) ?? null) : null,
    );
  }, [requests]);

  return (
    <Stack spacing={3}>
      <Typography variant="h4">Профіль</Typography>

      <Card>
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' } }}
          >
            <Avatar src={user?.avatarUrl ?? undefined} sx={{ width: 64, height: 64 }}>
              {user?.name?.charAt(0)}
            </Avatar>
            <Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="h6">{user?.name}</Typography>
                <Chip
                  size="small"
                  label={user?.role === 'ADMIN' ? 'Адміністратор' : 'Користувач'}
                  color={user?.role === 'ADMIN' ? 'primary' : 'default'}
                />
              </Stack>
              <Typography color="text.secondary">{user?.email}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Книг для обміну: {booksLoading ? '…' : (books?.length ?? 0)}
              </Typography>
            </Box>
            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={() => setEditOpen(true)}
              sx={{ ml: { sm: 'auto' } }}
            >
              Редагувати профіль
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {booksError && <Alert severity="error">{getErrorMessage(booksQueryError)}</Alert>}

      <Box id="exchange-requests" sx={{ scrollMarginTop: 96 }}>
        <Typography variant="h6" sx={{ mb: 1.5 }}>
          Вхідні запити на обмін
        </Typography>

        {isError && <Alert severity="error">{getErrorMessage(error)}</Alert>}

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : requests && requests.length > 0 ? (
          <Card>
            <Stack divider={<Divider />}>
              {requests.map((request) => (
                <CardContent key={request.id}>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1}
                    sx={{ justifyContent: 'space-between' }}
                  >
                    <Box>
                      <Typography variant="subtitle2">
                        {request.requester.name}{' '}
                        <Link href={`mailto:${request.requester.email}`}>
                          ({request.requester.email})
                        </Link>
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        хоче обмінятися на{' '}
                        {request.book.id ? (
                          <Link component={RouterLink} to={`/books/${request.book.id}`}>
                            {request.book.name}
                          </Link>
                        ) : (
                          request.book.name
                        )}
                      </Typography>
                      {request.message && (
                        <Typography variant="body2" sx={{ mt: 0.5, fontStyle: 'italic' }}>
                          “{request.message}”
                        </Typography>
                      )}
                    </Box>
                    <Stack spacing={1} sx={{ alignItems: { sm: 'flex-end' } }}>
                      <Typography variant="caption" color="text.disabled">
                        {new Date(request.createdAt).toLocaleString('uk-UA')}
                      </Typography>
                      <Chip
                        size="small"
                        label={exchangeDecisionStatusMeta[request.decisionStatus].label}
                        color={exchangeDecisionStatusMeta[request.decisionStatus].color}
                      />
                      <Button size="small" variant="outlined" onClick={() => setSelectedRequest(request)}>
                        Докладніше
                      </Button>
                    </Stack>
                  </Stack>
                </CardContent>
              ))}
            </Stack>
          </Card>
        ) : (
          <Typography color="text.secondary">Запитів на обмін ще немає.</Typography>
        )}
      </Box>

      <Box>
        <Typography variant="h6" sx={{ mb: 1.5 }}>
          Ваші пропозиції
        </Typography>

        {outgoingError && (
          <Alert severity="error" sx={{ mb: 1.5 }}>
            {getErrorMessage(outgoingQueryError)}
          </Alert>
        )}

        {outgoingLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={28} />
          </Box>
        ) : visibleOutgoingRequests && visibleOutgoingRequests.length > 0 ? (
          <Card>
            <Stack divider={<Divider />}>
              {visibleOutgoingRequests.map((request) => (
                <CardContent key={request.id}>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1.5}
                    sx={{ justifyContent: 'space-between' }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle2">
                        Обмін із {request.owner.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Ви хочете отримати{' '}
                        {request.book.id ? (
                          <Link component={RouterLink} to={`/books/${request.book.id}`}>
                            {request.book.name}
                          </Link>
                        ) : (
                          request.book.name
                        )}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Пропонуєте: {request.offeredBooks.map((book) => book.name).join(', ')}
                      </Typography>
                      {request.deliveryStatus === 'FAILED' && (
                        <Typography variant="caption" color="warning.main" sx={{ display: 'block' }}>
                          Email не доставлено, але запит збережено в системі.
                        </Typography>
                      )}
                    </Box>
                    <Stack spacing={0.75} sx={{ alignItems: { sm: 'flex-end' }, flexShrink: 0 }}>
                      <Chip
                        size="small"
                        label={exchangeDecisionStatusMeta[request.decisionStatus].label}
                        color={exchangeDecisionStatusMeta[request.decisionStatus].color}
                      />
                      <Typography variant="caption" color="text.disabled">
                        {new Date(request.decidedAt ?? request.createdAt).toLocaleString('uk-UA')}
                      </Typography>
                    </Stack>
                  </Stack>
                </CardContent>
              ))}
            </Stack>
            {outgoingRequests && outgoingRequests.length > 3 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 1 }}>
                <Button size="small" onClick={() => setShowAllOutgoing((current) => !current)}>
                  {showAllOutgoing ? 'Згорнути' : `Показати всі (${outgoingRequests.length})`}
                </Button>
              </Box>
            )}
          </Card>
        ) : (
          <Typography color="text.secondary">Ви ще не надсилали пропозицій обміну.</Typography>
        )}
      </Box>

      {user && (
        <ProfileFormDialog open={editOpen} user={user} onClose={() => setEditOpen(false)} />
      )}
      <ExchangeRequestDetailsDialog
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        onUpdated={setSelectedRequest}
      />
    </Stack>
  );
}
