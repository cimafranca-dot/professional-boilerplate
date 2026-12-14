import Joi from 'joi';

export const createTaskSchema = Joi.object({
    title: Joi.string().trim().min(1).max(160).required(),
    description: Joi.string().max(2000).allow('').optional(),
    priority: Joi.string().valid('low', 'medium', 'high').default('medium'),
    dueDate: Joi.date().iso().allow(null).optional(),
    assignedUserId: Joi.number().integer().positive().optional(),
});

export const updateTaskSchema = Joi.object({
    title: Joi.string().trim().min(1).max(160),
    description: Joi.string().max(2000).allow(''),
    status: Joi.string().valid('pending', 'done'),
    priority: Joi.string().valid('low', 'medium', 'high'),
    dueDate: Joi.date().iso().allow(null),
    isActive: Joi.boolean(),
    assignedUserId: Joi.number().integer().positive().optional(),
}).min(1);
