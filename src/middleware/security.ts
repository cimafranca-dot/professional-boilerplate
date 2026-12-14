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

        const configuredOrigins = config.frontendUrl
            .split(',')
            .map((url: string) => url.trim())
            .filter(Boolean);

        const allowedOrigins = new Set([
            ...configuredOrigins,
            config.frontendUrl,
            'https://professional-boilerplate-omega.vercel.app',
            'http://localhost:4200',
            'http://localhost:4301',
            'http://127.0.0.1:4200',
            'http://127.0.0.1:4301',
        ]);

        if (config.isDev && allowedOrigins.has(origin)) {
            callback(null, true);
            return;
        }

        if (config.isProd && allowedOrigins.has(origin)) {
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
