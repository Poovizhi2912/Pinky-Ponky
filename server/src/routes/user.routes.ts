import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { updateProfileSchema } from '../validators/user.validator';

const router = Router();

router.get('/', protect, userController.getUsers);
router.patch('/profile', protect, validate(updateProfileSchema), userController.updateProfile);
router.get('/:username', userController.getUserByUsername);

export default router;
