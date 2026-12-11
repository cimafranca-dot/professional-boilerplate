import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index
} from 'typeorm';

export type UserRole = 'admin' | 'user';

@Entity('users')
@Index(['email'], { unique: true })
@Index(['verificationToken'], { unique: true })
@Index(['resetPasswordToken'], { unique: true })
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 255, select: false })
  password!: string;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ type: 'enum', enum: ['admin', 'user'], default: 'user' })
  role!: UserRole;

  // === EMAIL VERIFICATION FIELDS ===

  @Column({ type: 'boolean', default: false })
  isVerified!: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  verificationToken!: string | null;

  @Column({ type: 'datetime', nullable: true })
  verificationTokenExpiry!: Date | null;

  // === PASSWORD RESET FIELDS ===

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  resetPasswordToken!: string | null;

  @Column({ type: 'datetime', nullable: true })
  resetPasswordExpiry!: Date | null;

  // === EXISTING FIELDS ===

  @Column({ type: 'int', nullable: true })
  age!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}