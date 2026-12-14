import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from '../config/env';

export const helmetMiddleware = helmet({
    contentSecurityPolicy: config.isProd ? undefined : false,
    crossOriginEmbedderPolicy: false,
});

export const corsMiddleware = cors({
    origin: (origin, callback) => {
        if (!origin) {
            callback(null, true);
            return;
        }

        const allowedOrigins = new Set([
            config.frontendUrl,
            'http://localhost:4200',
            'http://localhost:4301',
            'http://127.0.0.1:4200',
            'http://127.0.0.1:4301',
        ]);

        if (config.isDev && allowedOrigins.has(origin)) {
            callback(null, true);
            return;
        }

        if (config.isProd && origin === config.frontendUrl) {
            callback(null, true);
            return;
        }

        callback(new Error(`CORS origin denied: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
});

export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests, please try again later',
        },
    },
});
