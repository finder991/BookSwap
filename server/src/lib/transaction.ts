import { Prisma } from '../generated/prisma/client';
import { prisma } from './prisma';

const MAX_SERIALIZABLE_ATTEMPTS = 3;
const BASE_RETRY_DELAY_MS = 25;
const MAX_RETRY_DELAY_MS = 200;

const waitBeforeRetry = async (attempt: number): Promise<void> => {
  const exponentialDelay = Math.min(BASE_RETRY_DELAY_MS * 2 ** (attempt - 1), MAX_RETRY_DELAY_MS);
  const jitter = Math.floor(Math.random() * BASE_RETRY_DELAY_MS);

  await new Promise<void>((resolve) => setTimeout(resolve, exponentialDelay + jitter));
};

export async function runSerializable<T>(
  operation: (transaction: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      const canRetry =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034' &&
        attempt < MAX_SERIALIZABLE_ATTEMPTS;

      if (!canRetry) throw error;
      await waitBeforeRetry(attempt);
    }
  }
}
