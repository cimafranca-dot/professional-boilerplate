import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { User } from './user';

export type TaskStatus = 'pending' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

@Entity('tasks')
export class Task {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: 'varchar', length: 160 })
    title!: string;

    @Column({ type: 'text', nullable: true })
    description!: string | null;

    @Column({ type: 'enum', enum: ['pending', 'done'], default: 'pending' })
    status!: TaskStatus;

    @Column({ type: 'enum', enum: ['low', 'medium', 'high'], default: 'medium' })
    priority!: TaskPriority;

    @Column({ type: 'datetime', nullable: true })
    dueDate!: Date | null;

    @Column({ type: 'boolean', default: true })
    isActive!: boolean;

    @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'userId' })
    user!: User;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
