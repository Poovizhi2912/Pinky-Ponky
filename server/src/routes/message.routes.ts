import { Router } from 'express';
import * as messageController from '../controllers/message.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { sendMessageSchema } from '../validators/message.validator';

const router = Router();

router.use(protect);

router.get('/:conversationId', messageController.getMessages);
router.post('/', validate(sendMessageSchema), messageController.sendMessage);
router.patch('/:conversationId/read', messageController.markRead);

export default router;
