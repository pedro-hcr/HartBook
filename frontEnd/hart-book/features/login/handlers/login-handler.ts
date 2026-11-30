'use server';

import { loginSchema, type LoginFormData } from '../login-schema';

export type LoginActionResult =
  | { success: true; user: { id: string; name: string; email: string, organizationId: number } }
  | { success: false; message: string };

const getApiUrl = (): string => {
  return process.env.API_URL ?? 'http://localhost:8080';
};

export async function loginUser(
  prevState: LoginActionResult,
  formData: FormData
): Promise<LoginActionResult> {
  const apiUrl = getApiUrl();

  // Extract form data
  const rawData = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  };

  // Validate using Zod schema
  const validationResult = loginSchema.safeParse(rawData);

  if (!validationResult.success) {
    const firstError = validationResult.error.issues[0]?.message ?? 'Dados inválidos';
    return {
      success: false,
      message: firstError,
    };
  }

  // Login via API
  try {
    const response = await fetch(`${apiUrl}/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validationResult.data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        message: errorData.message ?? 'Credenciais inválidas. Verifique seu email e senha.',
      };
    }

    const userData = await response.json();

    return {
      success: true,
      user: {
        id: String(userData.id),
        name: userData.name,
        email: userData.email,
        organizationId: Number(userData.organizationId),
      },
    };
  } catch (error) {
    console.error('[Server] Login error:', error);
    return {
      success: false,
      message: 'Erro ao conectar com o servidor. Tente novamente.',
    };
  }
}
