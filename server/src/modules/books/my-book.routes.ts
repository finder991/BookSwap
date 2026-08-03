import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { uploadBookPhoto } from '../../middleware/upload';
import * as bookController from './book.controller';

const router = Router();
router.use(authenticate);

router.get('/', bookController.listMine);
router.post('/', uploadBookPhoto, bookController.create);
router.patch('/:id', uploadBookPhoto, bookController.update);

export default router;
