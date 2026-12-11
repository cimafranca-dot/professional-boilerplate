import { AppDataSource } from '../config/data-source';
import { User } from '../entities/user';
import { NotFoundError, ConflictError, ForbiddenError } from '../utils/errors';
import bcrypt from 'bcrypt';
import { createLogger } from '../utils/logger';

const logger = createLogger('UserService');
const userRepository = AppDataSource.getRepository(User);

interface FindAllOptions {
    page: number;
    limit: number;
    sort: string;
    order: 'ASC' | 'DESC';
}

interface AdminOverview {
    totalUsers: number;
    activeUsers: number;
    disabledUsers: number;
    activeAdmins: number;
    recentUsers: Array<Pick<User, 'id' | 'name' | 'email' | 'role' | 'isActive' | 'createdAt'>>;
}

export class UserService {
    static async getAdminOverview(): Promise<AdminOverview> {
        const [
            totalUsers,
            activeUsers,
            disabledUsers,
            activeAdmins,
            recentUsers,
        ] = await Promise.all([
            userRepository.count(),
            userRepository.count({ where: { isActive: true } }),
            userRepository.count({ where: { isActive: false } }),
            userRepository.count({ where: { isActive: true, role: 'admin' } }),
            userRepository.find({
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                    isActive: true,
                    createdAt: true,
                },
                order: { createdAt: 'DESC' },
                take: 5,
            }),
        ]);

        return {
            totalUsers,
            activeUsers,
            disabledUsers,
            activeAdmins,
            recentUsers,
        };
    }

    static async findAll(options: FindAllOptions): Promise<[User[], number]> {
        const { page, limit, sort, order } = options;
        const skip = (page - 1) * limit;
        
        return userRepository.findAndCount({
            select: {
                id: true,
                name: true,
                email: true,
                isActive: true,
                isVerified: true,
                role: true,
                age: true,
                createdAt: true,
                updatedAt: true,
            },
            order: { [sort]: order },
            skip,
            take: limit,
        });
    }

    static async findById(id: number): Promise<User> {
        const user = await userRepository.findOne({
            where: { id },
            select: {
                id: true,
                name: true,
                email: true,
                isActive: true,
                isVerified: true,
                role: true,
                age: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        
        if (!user) {
            throw new NotFoundError('User', id);
        }
        
        return user;
    }

    static async create(data: { 
        name: string; 
        email: string; 
        password: string; 
        age?: number;
        role?: 'admin' | 'user';
    }): Promise<User> {
        const existing = await userRepository.findOne({ 
            where: { email: data.email } 
        });
        
        if (existing) {
            throw new ConflictError('A user with this email already exists');
        }
        
        const hashedPassword = await bcrypt.hash(data.password, 10);
        
        const user = userRepository.create({
            ...data,
            password: hashedPassword,
            role: data.role ?? 'user',
            isVerified: true,
        });
        
        const savedUser = await userRepository.save(user);
        delete (savedUser as any).password;
        
        return savedUser;
    }

    static async update(
        id: number,
        data: Partial<User>,
        actorId: number
    ): Promise<User> {
        const user = await userRepository.findOne({ where: { id } });
        
        if (!user) {
            throw new NotFoundError('User', id);
        }

        if (
            id === actorId &&
            (data.isActive === false || (data.role && data.role !== user.role))
        ) {
            throw new ForbiddenError('You cannot disable or change your own role');
        }

        const removesActiveAdmin =
            user.role === 'admin' &&
            user.isActive &&
            (data.isActive === false || data.role === 'user');
        if (
            removesActiveAdmin &&
            (await userRepository.count({ where: { role: 'admin', isActive: true } })) <= 1
        ) {
            throw new ForbiddenError('At least one active administrator must remain');
        }
        
        if (data.email && data.email !== user.email) {
            const existing = await userRepository.findOne({ 
                where: { email: data.email } 
            });
            
            if (existing) {
                throw new ConflictError('A user with this email already exists');
            }
        }
        
        Object.assign(user, data);
        
        return userRepository.save(user);
    }

    static async delete(id: number, actorId: number): Promise<void> {
        const user = await userRepository.findOne({ where: { id } });
        
        if (!user) {
            throw new NotFoundError('User', id);
        }

        if (id === actorId) {
            throw new ForbiddenError('You cannot delete your own account');
        }

        if (
            user.role === 'admin' &&
            user.isActive &&
            (await userRepository.count({ where: { role: 'admin', isActive: true } })) <= 1
        ) {
            throw new ForbiddenError('At least one active administrator must remain');
        }
        
        await userRepository.remove(user);
    }
}
