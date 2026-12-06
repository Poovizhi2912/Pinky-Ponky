import { Router } from 'express';
import * as conversationController from '../controllers/conversation.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  addGroupMembersSchema,
  createConversationSchema,
  createGroupSchema,
  updateGroupSchema,
} from '../validators/conversation.validator';

const router = Router();

router.use(protect);

router.get('/', conversationController.getConversations);
router.post('/', validate(createConversationSchema), conversationController.createOrGetConversation);
router.post('/group', validate(createGroupSchema), conversationController.createGroup);
router.post('/contact/:username', conversationController.contactByUsername);
router.get('/:id', conversationController.getConversation);
router.patch('/:id/group', validate(updateGroupSchema), conversationController.updateGroup);
router.post('/:id/members', validate(addGroupMembersSchema), conversationController.addMembers);
router.post('/:id/exit', conversationController.exitGroup);

export default router;
