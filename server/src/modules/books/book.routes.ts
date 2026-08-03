import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as bookController from './book.controller';

const router = Router();
router.use(authenticate);

router.get('/', bookController.list);
router.get('/:id', bookController.detail);
router.delete('/:id', bookController.remove);

export default router;
