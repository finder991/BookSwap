import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { exchangeRateLimiter } from '../../middleware/rate-limit';
import * as exchangeController from './exchange.controller';

export const exchangeBookRoutes = Router();
exchangeBookRoutes.use(authenticate);
exchangeBookRoutes.post('/:id/exchange-request', exchangeRateLimiter, exchangeController.requestForBook);

export const exchangeInboxRoutes = Router();
exchangeInboxRoutes.use(authenticate);
exchangeInboxRoutes.get('/summary', exchangeController.getIncomingSummary);
exchangeInboxRoutes.get('/outgoing', exchangeController.listOutgoing);
exchangeInboxRoutes.get('/', exchangeController.listIncoming);
exchangeInboxRoutes.patch('/:id', exchangeController.decide);
