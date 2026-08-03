import type { Request, Response } from 'express';
import { idParamSchema } from '../../lib/fields';
import { createExchangeRequestSchema, exchangeDecisionSchema } from './exchange.schema';
import * as exchangeService from './exchange.service';

export async function requestForBook(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const { message, offeredBookIds } = createExchangeRequestSchema.parse(req.body ?? {});
  const { emailDelivered } = await exchangeService.requestExchange(
    id,
    req.user!.id,
    offeredBookIds,
    message,
  );
  res.status(202).json({
    message: emailDelivered
      ? 'Запит створено, лист надіслано власнику книги'
      : 'Запит створено, але лист не вдалося доставити',
    emailDelivered,
  });
}

export async function listIncoming(req: Request, res: Response): Promise<void> {
  const data = await exchangeService.listIncoming(req.user!.id);
  res.json({ data });
}

export async function listOutgoing(req: Request, res: Response): Promise<void> {
  const data = await exchangeService.listOutgoing(req.user!.id);
  res.json({ data });
}

export async function getIncomingSummary(req: Request, res: Response): Promise<void> {
  const summary = await exchangeService.getIncomingSummary(req.user!.id);
  res.json(summary);
}

export async function decide(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const { decision } = exchangeDecisionSchema.parse(req.body);
  const request = await exchangeService.decideExchange(id, req.user!.id, decision);
  res.json({ request });
}
