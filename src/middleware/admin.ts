import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/user';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

const userRepository = AppDataSource.getRepository(User);

export const adminMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    if (!req.user) {
        throw new UnauthorizedError();
    }

    const user = await userRepository.findOne({
        where: { id: req.user.userId },
        select: { id: true, isActive: true, role: true },
    });

    if (!user || !user.isActive) {
        throw new UnauthorizedError('Account is unavailable');
    }

    if (user.role !== 'admin') {
        throw new ForbiddenError('Administrator access required');
    }

    next();
};
