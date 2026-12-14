import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/task';
import { User } from '../entities/user';
import { ForbiddenError, NotFoundError } from '../utils/errors';

type CreateTaskInput = {
    title: string;
    description?: string;
    priority?: 'low' | 'medium' | 'high';
    dueDate?: Date | null;
    assignedUserId?: number;
};

type UpdateTaskInput = Partial<CreateTaskInput> & {
    status?: 'pending' | 'done';
    isActive?: boolean;
};

const taskRepository = AppDataSource.getRepository(Task);
const userRepository = AppDataSource.getRepository(User);

export class TaskService {
    static async findAll(userId: number): Promise<Task[]> {
        const actor = await userRepository.findOneBy({ id: userId });
        if (!actor) {
            throw new NotFoundError('User', userId);
        }

        if (actor.role === 'admin') {
            return taskRepository.find({
                relations: { user: true },
                order: { createdAt: 'DESC' },
            });
        }

        return taskRepository.find({
            where: { user: { id: userId } },
            relations: { user: true },
            order: { createdAt: 'DESC' },
        });
    }

    static async create(userId: number, input: CreateTaskInput): Promise<Task> {
        const actor = await userRepository.findOneBy({ id: userId });
        if (!actor) {
            throw new NotFoundError('User', userId);
        }

        let assignedUser = actor;
        if (input.assignedUserId) {
            if (actor.role !== 'admin') {
                throw new ForbiddenError('Only administrators can assign tasks');
            }

            const requestedUser = await userRepository.findOneBy({
                id: input.assignedUserId,
                isActive: true,
            });
            if (!requestedUser) {
                throw new NotFoundError('User', input.assignedUserId);
            }
            assignedUser = requestedUser;
        }

        const { assignedUserId: _assignedUserId, ...taskInput } = input;
        const task = taskRepository.create({
            ...taskInput,
            description: taskInput.description || null,
            dueDate: taskInput.dueDate || null,
            user: assignedUser,
        });

        return taskRepository.save(task);
    }

    static async update(
        userId: number,
        taskId: number,
        input: UpdateTaskInput
    ): Promise<Task> {
        const actor = await userRepository.findOneBy({ id: userId });
        if (!actor) {
            throw new NotFoundError('User', userId);
        }

        const task = await taskRepository.findOne({
            where: actor.role === 'admin'
                ? { id: taskId }
                : { id: taskId, user: { id: userId } },
            relations: { user: true },
        });

        if (!task) {
            throw new NotFoundError('Task', taskId);
        }

        const { assignedUserId, ...taskInput } = input;
        Object.assign(task, taskInput);

        if (assignedUserId) {
            if (actor.role !== 'admin') {
                throw new ForbiddenError('Only administrators can reassign tasks');
            }
            const assignedUser = await userRepository.findOneBy({
                id: assignedUserId,
                isActive: true,
            });
            if (!assignedUser) {
                throw new NotFoundError('User', assignedUserId);
            }
            task.user = assignedUser;
        }

        return taskRepository.save(task);
    }

    static async delete(userId: number, taskId: number): Promise<void> {
        const actor = await userRepository.findOneBy({ id: userId });
        if (!actor) {
            throw new NotFoundError('User', userId);
        }

        const task = await taskRepository.findOne({
            where: actor.role === 'admin'
                ? { id: taskId }
                : { id: taskId, user: { id: userId } },
        });

        if (!task) {
            throw new NotFoundError('Task', taskId);
        }

        await taskRepository.remove(task);
    }
}
