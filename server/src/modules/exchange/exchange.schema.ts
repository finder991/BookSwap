import { z } from 'zod';

export const createExchangeRequestSchema = z.object({
  message: z.string().trim().max(500, 'Повідомлення має містити не більше 500 символів').optional(),
  offeredBookIds: z.array(z.uuid('Некоректний ідентифікатор книги')).min(1, 'Оберіть хоча б одну книгу'),
});

export const exchangeDecisionSchema = z.object({
  decision: z.enum(['ACCEPTED', 'REJECTED']),
});
