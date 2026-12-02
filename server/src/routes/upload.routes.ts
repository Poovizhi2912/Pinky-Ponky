import { NextFunction, Request, Response, Router } from 'express';
import * as uploadController from '../controllers/upload.controller';
import { avatarUploadMiddleware, uploadMiddleware } from '../config/upload';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.use(protect);

router.post('/', (req: Request, res: Response, next: NextFunction) => {
  uploadMiddleware.single('file')(req, res, (err: unknown) => {
    if (err) {
      next(err);
      return;
    }
    void uploadController.uploadAttachment(req, res, next);
  });
});

router.post('/avatar', (req: Request, res: Response, next: NextFunction) => {
  avatarUploadMiddleware.single('file')(req, res, (err: unknown) => {
    if (err) {
      next(err);
      return;
    }
    void uploadController.uploadProfileAvatar(req, res, next);
  });
});

export default router;