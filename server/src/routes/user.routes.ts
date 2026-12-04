import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  setContactLinkVisitorPublishedSchema,
  updateProfileSchema,
} from '../validators/user.validator';

const router = Router();

router.get('/', protect, userController.getUsers);
router.get('/contact-link/visitors', protect, userController.getContactLinkVisitors);
router.patch(
  '/contact-link/visitors/:visitorId/published',
  protect,
  validate(setContactLinkVisitorPublishedSchema),
  userController.setContactLinkVisitorPublished,
);
router.patch('/profile', protect, validate(updateProfileSchema), userController.updateProfile);
router.get('/:username', userController.getUserByUsername);

export default router;
