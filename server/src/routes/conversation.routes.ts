import { Router } from 'express';
import * as conversationController from '../controllers/conversation.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createConversationSchema } from '../validators/conversation.validator';

const router = Router();

router.use(protect);

router.get('/', conversationController.getConversations);
router.post('/', validate(createConversationSchema), conversationController.createOrGetConversation);
router.post('/contact/:username', conversationController.contactByUsername);
router.get('/:id', conversationController.getConversation);

export default router;
