import { DataSource } from 'typeorm';
import { config } from './env';
import { User } from '../entities/user';
import { Task } from '../entities/task';
import path from 'path';

export const AppDataSource = new DataSource({
    type: 'mysql',
    host: config.db.host,
    port: config.db.port,
    username: config.db.username,
    password: config.db.password,
    database: config.db.database,
    // SSL for cloud databases (only when DB_SSL=true)
    ssl: config.db.ssl ? { rejectUnauthorized: false } : undefined,
    entities: [User, Task],
    synchronize: false,
    migrations: [path.join(__dirname, '../migrations/*.{ts,js}')],
    logging: config.isDev ? ['error', 'warn', 'info'] : ['error'],
    extra: {
        connectionLimit: config.isProd ? 20 : 5,
    },
});
