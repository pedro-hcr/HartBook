'use server';

import { z } from 'zod';
import { ebookResponseSchema, type EbookResponse } from '@/schemas/ebook.schema';

export type GetEbooksActionResult =
  | { success: true; ebooks: EbookResponse[] }
  | { success: false; message: string };

const getApiUrl = (): string => process.env.API_URL ?? 'http://localhost:8080';

const ebooksResponseSchema = z.array(ebookResponseSchema);

export async function getEbooksByOrganization(
  organizationId: string
): Promise<GetEbooksActionResult> {
  const orgId = Number(organizationId);

  console.log('[Server] Fetching ebooks for organization ID:', orgId);

  if (!Number.isInteger(orgId) || orgId <= 0) {
    return { success: false, message: 'Organization ID inválido.' };
  }

  try {
    const response = await fetch(`${getApiUrl()}/ebooks/byOrganization/${orgId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        message: errorData.message ?? 'Erro ao buscar ebooks. Tente novamente.',
      };
    }

    const responseData = await response.json();

    console.log('[Server] Ebooks response:', responseData);

    const validation = ebooksResponseSchema.safeParse(responseData);
    if (!validation.success) {
      console.error('[Server] Ebooks response validation failed:', validation.error);
      return { success: false, message: 'Resposta inválida do servidor.' };
    }

    return { success: true, ebooks: validation.data };
  } catch (error) {
    console.error('[Server] Get ebooks error:', error);
    return { success: false, message: 'Erro ao conectar com o servidor. Tente novamente.' };
  }
}