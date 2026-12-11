import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import { createTaskSchema, updateTaskSchema } from '../dto/task.dto';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { idParamSchema } from '../dto/user.dto';

export const taskRoutes = Router();

taskRoutes.use(authMiddleware);

taskRoutes.get('/', asyncHandler(TaskController.getAll));

taskRoutes.post(
    '/',
    validate(createTaskSchema),
    asyncHandler(TaskController.create)
);

taskRoutes.patch(
    '/:id',
    validate(idParamSchema, 'params'),
    validate(updateTaskSchema),
    asyncHandler(TaskController.update)
);

taskRoutes.delete(
    '/:id',
    validate(idParamSchema, 'params'),
    asyncHandler(TaskController.delete)
);
