import { z } from 'zod';

// Form schema - campos que o usuário preenche no formulário
export const createEbookSchema = z.object({
  title: z.string().trim().min(1, 'O título é obrigatório').max(120, 'O título não pode ultrapassar 120 caracteres'),
  theme: z.string().trim().optional(),
  customTheme: z.string().trim().min(1, 'O tema é obrigatório'),
  targetAudience: z.string().trim().min(1, 'O público-alvo é obrigatório'),
  languageType: z.string().trim().min(1, 'A linguagem é obrigatória'),
  rules: z.string().trim().optional(),
  observations: z.string().trim().optional(),
});

export type CreateEbookFormData = z.infer<typeof createEbookSchema>;

// Schema completo da requisição para a API (inclui campos com valores padrão)
export const createEbookApiSchema = z.object({
  organizationId: z.number().int().positive(),
  title: z.string().min(1).max(120),
  theme: z.string().min(1),
  customTheme: z.string().optional().nullable(),
  colorScheme: z.array(z.object({
    name: z.string(),
    hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  })).min(1),
  rules: z.string().optional().nullable(),
  targetAudience: z.string().min(1),
  languageType: z.string().min(1),
  observations: z.string().optional().nullable(),
});

export type CreateEbookApiRequest = z.infer<typeof createEbookApiSchema>;

// Schema da resposta da API
export const ebookResponseSchema = z.object({
  id: z.number().int().positive(),
  organizationId: z.number().int().positive(),
  title: z.string(),
  theme: z.string(),
  customTheme: z.string(),
  colorScheme: z.array(z.object({
    name: z.string(),
    hex: z.string(),
  })),
  rules: z.string().nullable(),
  targetAudience: z.string(),
  languageType: z.string(),
  observations: z.string().nullable(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED', 'GENERATED']),
});

export type EbookResponse = z.infer<typeof ebookResponseSchema>;

export const createChapterApiSchema = z.object({
  title: z.string().min(1),
  content: z.string(),
  position: z.number().int().min(0),
});

export type CreateChapterApiRequest = z.infer<typeof createChapterApiSchema>;

export const chapterResponseSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  content: z.string(),
  position: z.number().int().min(0),
});

export type ChapterResponse = z.infer<typeof chapterResponseSchema>;

export const updateChapterApiSchema = z.object({
  title: z.string().trim().min(1),
  content: z.string(),
  position: z.number().int().nonnegative().optional(),
});

export type UpdateChapterApiRequest = z.infer<typeof updateChapterApiSchema>;