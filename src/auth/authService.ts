import { IS_DEMO_MODE } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import type { AdminUser } from '@/types/domain';

const DEMO_SESSION_KEY = 'compras_restaurante_demo_admin';
export const DEMO_ADMIN_EMAIL = 'admin@exemplo.com';
export const DEMO_ADMIN_PASS = 'admin123';

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  if (IS_DEMO_MODE || !supabase) {
    try {
      const raw = sessionStorage.getItem(DEMO_SESSION_KEY);
      return raw ? (JSON.parse(raw) as AdminUser) : null;
    } catch {
      return null;
    }
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return null;

  const { data: adminRow, error } = await supabase
    .from('administradores')
    .select('user_id, nome, email, ativo')
    .eq('user_id', user.id)
    .eq('ativo', true)
    .maybeSingle();

  if (error || !adminRow) {
    await supabase.auth.signOut();
    return null;
  }

  return {
    id: adminRow.user_id,
    nome: adminRow.nome,
    email: adminRow.email,
  };
}

export async function signInAdmin(
  email: string,
  password: string
): Promise<AdminUser> {
  const cleanEmail = email.trim().toLowerCase();

  if (IS_DEMO_MODE || !supabase) {
    if (cleanEmail !== DEMO_ADMIN_EMAIL || password !== DEMO_ADMIN_PASS) {
      throw new Error(
        `Credenciais inválidas no modo demonstração. Use ${DEMO_ADMIN_EMAIL} / ${DEMO_ADMIN_PASS}.`
      );
    }
    const admin: AdminUser = {
      id: 'demo-admin',
      nome: 'Administrador (Demo)',
      email: DEMO_ADMIN_EMAIL,
    };
    sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(admin));
    return admin;
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error || !data.user) {
    throw new Error('E-mail ou senha incorretos.');
  }

  const { data: adminRow, error: adminErr } = await supabase
    .from('administradores')
    .select('user_id, nome, email, ativo')
    .eq('user_id', data.user.id)
    .eq('ativo', true)
    .maybeSingle();

  if (adminErr || !adminRow) {
    await supabase.auth.signOut();
    throw new Error('Este usuário não possui permissão administrativa.');
  }

  return {
    id: adminRow.user_id,
    nome: adminRow.nome,
    email: adminRow.email,
  };
}

export async function signOutAdmin(): Promise<void> {
  if (IS_DEMO_MODE || !supabase) {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    return;
  }
  await supabase.auth.signOut();
}
