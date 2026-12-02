import { Router } from 'express';
import * as messageController from '../controllers/message.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { deleteMessageSchema, sendMessageSchema } from '../validators/message.validator';

const router = Router();

router.use(protect);

router.get('/:conversationId', messageController.getMessages);
router.post('/', validate(sendMessageSchema), messageController.sendMessage);
router.patch('/:conversationId/read', messageController.markRead);
router.delete('/:messageId', validate(deleteMessageSchema), messageController.deleteMessage);

export default router;
