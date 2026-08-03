import { Router } from 'express';
import authRoutes from './modules/auth/auth.routes';
import bookRoutes from './modules/books/book.routes';
import myBookRoutes from './modules/books/my-book.routes';
import { exchangeBookRoutes, exchangeInboxRoutes } from './modules/exchange/exchange.routes';
import userRoutes from './modules/users/user.routes';

export const apiRouter = Router();

apiRouter.use('/auth', authRoutes);
apiRouter.use('/me/books', myBookRoutes);
apiRouter.use('/me/exchange-requests', exchangeInboxRoutes);
apiRouter.use('/books', bookRoutes);
apiRouter.use('/books', exchangeBookRoutes);
apiRouter.use('/users', userRoutes);
