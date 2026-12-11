import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/task';
import { User } from '../entities/user';
import { NotFoundError } from '../utils/errors';

type CreateTaskInput = {
    title: string;
    description?: string;
    priority?: 'low' | 'medium' | 'high';
    dueDate?: Date | null;
};

type UpdateTaskInput = Partial<CreateTaskInput> & {
    status?: 'pending' | 'done';
    isActive?: boolean;
};

const taskRepository = AppDataSource.getRepository(Task);
const userRepository = AppDataSource.getRepository(User);

export class TaskService {
    static async findAll(userId: number): Promise<Task[]> {
        return taskRepository.find({
            where: { user: { id: userId } },
            relations: { user: true },
            order: { createdAt: 'DESC' },
        });
    }

    static async create(userId: number, input: CreateTaskInput): Promise<Task> {
        const user = await userRepository.findOneBy({ id: userId });
        if (!user) {
            throw new NotFoundError('User', userId);
        }

        const task = taskRepository.create({
            ...input,
            description: input.description || null,
            dueDate: input.dueDate || null,
            user,
        });

        return taskRepository.save(task);
    }

    static async update(
        userId: number,
        taskId: number,
        input: UpdateTaskInput
    ): Promise<Task> {
        const task = await taskRepository.findOne({
            where: { id: taskId, user: { id: userId } },
            relations: { user: true },
        });

        if (!task) {
            throw new NotFoundError('Task', taskId);
        }

        Object.assign(task, input);
        return taskRepository.save(task);
    }

    static async delete(userId: number, taskId: number): Promise<void> {
        const task = await taskRepository.findOne({
            where: { id: taskId, user: { id: userId } },
        });

        if (!task) {
            throw new NotFoundError('Task', taskId);
        }

        await taskRepository.remove(task);
    }
}
