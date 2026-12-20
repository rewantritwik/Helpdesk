import express from 'express';
import { listUsers } from '../controllers/user.controller.js';
import { authorize, protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);
router.get('/', authorize('admin'), listUsers);

export default router;
