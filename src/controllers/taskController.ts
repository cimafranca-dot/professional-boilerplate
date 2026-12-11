import { Request, Response } from 'express';
import { TaskService } from '../services/taskService';
import { sendCreated, sendNoContent, sendSuccess } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

const getUserId = (req: Request): number => {
    if (!req.user) {
        throw new UnauthorizedError();
    }

    return req.user.userId;
};

export class TaskController {
    static async getAll(req: Request, res: Response) {
        const tasks = await TaskService.findAll(getUserId(req));
        sendSuccess(res, tasks);
    }

    static async create(req: Request, res: Response) {
        const task = await TaskService.create(getUserId(req), req.body);
        sendCreated(res, task, 'Task created successfully');
    }

    static async update(req: Request, res: Response) {
        const task = await TaskService.update(
            getUserId(req),
            Number(req.params.id),
            req.body
        );
        sendSuccess(res, task, 'Task updated successfully');
    }

    static async delete(req: Request, res: Response) {
        await TaskService.delete(
            getUserId(req),
            Number(req.params.id)
        );
        sendNoContent(res);
    }
}
