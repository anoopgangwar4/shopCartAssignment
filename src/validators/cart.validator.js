import { z } from 'zod';

export const addItemSchema = z.object({
  productId: z
    .string({ required_error: 'productId is required' })
    .trim()
    .min(1, 'productId cannot be empty'),

  productName: z
    .string({ required_error: 'productName is required' })
    .trim()
    .min(1, 'productName cannot be empty'),

  category: z
    .string({ required_error: 'category is required' })
    .trim()
    .min(1, 'category cannot be empty'),

  quantity: z
    .number({ required_error: 'quantity is required', invalid_type_error: 'quantity must be a number' })
    .int('quantity must be an integer')
    .positive('quantity must be greater than 0'),

  unitPrice: z
    .number({ required_error: 'unitPrice is required', invalid_type_error: 'unitPrice must be a number' })
    .positive('unitPrice must be greater than 0'),
});

export const productIdParamSchema = z.object({
  productId: z
    .string({ required_error: 'productId param is required' })
    .trim()
    .min(1, 'productId cannot be empty'),
});
