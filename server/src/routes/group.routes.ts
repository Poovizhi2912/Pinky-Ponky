import { Router } from 'express';
import * as groupController from '../controllers/group.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  addGroupMemberSchema,
  createGroupSchema,
  updateGroupSchema,
} from '../validators/group.validator';

const router = Router();

router.use(protect);

router.get('/', groupController.getGroups);
router.post('/', validate(createGroupSchema), groupController.createGroup);
router.patch('/:id', validate(updateGroupSchema), groupController.updateGroup);
router.post('/:id/members', validate(addGroupMemberSchema), groupController.addGroupMember);
router.post('/:id/exit', groupController.exitGroup);

export default router;
