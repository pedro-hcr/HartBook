'use server';

import { registerSchema, type RegisterFormData } from '../schemas/register-schema';

export type RegisterActionResult =
  | { success: true; userId: string; organizationId: string; data: RegisterFormData }
  | { success: false; message: string };

const getApiUrl = (): string => process.env.API_URL ?? 'http://localhost:8080';

export async function registerUser(
  prevState: RegisterActionResult,
  formData: FormData
): Promise<RegisterActionResult> {
  const apiUrl = getApiUrl();
  
  // #regionExtract form data
  const rawData = {
    name: formData.get('name') as string,
    email: formData.get('email') as string,
    password: formData.get('password') as string,
    confirmPassword: formData.get('confirmPassword') as string,
  };
  // #endregion

  // #region Validate using Zod schema
  const validationResult = registerSchema.safeParse(rawData);

  if (!validationResult.success) {
    // Return first validation error message for simplicity
    const firstError = validationResult.error.issues[0]?.message ?? 'Dados inválidos';
    return {
      success: false,
      message: firstError,
    };
  }

  // #endregion

  // #region Create user via API

  const userResponse = await fetch(`${apiUrl}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: validationResult.data.name,
      email: validationResult.data.email,
      password: validationResult.data.password,
    }),
  });

  if (!userResponse.ok) {
    const errorData = await userResponse.json().catch(() => ({}));
    return {
      success: false,
      message: errorData.message ?? 'Erro ao criar usuário. Tente novamente.',
    };
  }
  // #endregion
  
  const userData = await userResponse.json();
  const userId = userData.id;

  // #region Create organization
  const firstName = validationResult.data.name.split(' ')[0];
  const organizationName = `${firstName}'s Organization`;

  const orgResponse = await fetch(`${apiUrl}/organizations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: organizationName,
    }),
  });

  if (!orgResponse.ok) {
    const errorData = await orgResponse.json().catch(() => ({}));
    return {
      success: false,
      message: errorData.message ?? 'Erro ao criar organização. Tente novamente.',
    };
  }
  // #endregion

  const orgData = await orgResponse.json();
  const organizationId = String(orgData.id);

  // Assign user to organization
  try {
    const numericUserId = Number(userId);
    const assignResponse = await fetch(`${apiUrl}/organizations/${organizationId}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: numericUserId,
      }),
    });

    if (!assignResponse.ok) {
      const errorData = await assignResponse.json().catch(() => ({}));
      console.warn('[Server] Failed to assign user to organization:', errorData);
      // Don't fail registration if assignment fails - log and continue
    } else {
      console.log('[Server] User assigned to organization successfully');
    }
  } catch (assignError) {
    console.warn('[Server] Error assigning user to organization:', assignError);
    // Don't fail registration if assignment fails - log and continue
  }

  console.log('[Server] Registration completed:', { userId, organizationId, data: validationResult.data });

  return {
    success: true,
    userId,
    organizationId,
    data: validationResult.data,
  };
}