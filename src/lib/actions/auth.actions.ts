
'use server';

import { redirect } from 'next/navigation';
import { getFullSession, loginAction, logoutAction } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import type { SessionUser, UserPermissions } from '../types';
import { getDefaultPermissions } from '@/lib/permissions';

// Define the order of pages to check for redirection after login.
const orderedRedirects: (keyof UserPermissions)[] = [
  'overview',
  'daily-report',
  'purchases',
  'sales',
  'pos',
  'vows',
  'contributions',
  'expenses',
  'barns',
  'wallets',
  'users',
  'livestockTypes',
  'reports',
  'settings',
  'logs',
];

// Map the permission keys to actual URL paths.
const permissionToPathMap: Record<string, string> = {
  overview: '/dashboard',
  users: '/users',
  barns: '/barns',
  livestockTypes: '/livestock-types',
  purchases: '/purchases',
  sales: '/sales',
  pos: '/sales/pos',
  deferredSales: '/sales/deferred',
  vows: '/vows',
  contributions: '/contributions',
  expenses: '/expenses',
  wallets: '/wallets',
  settings: '/settings',
  reports: '/reports',
  logs: '/logs',
  'daily-report': '/daily-report', // Added for mapping
  'settlement': '/settlement', // Added for mapping
};


export async function login(prevState: string | undefined, formData: FormData) {
  const username = String(formData.get('username') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!username || !password) {
    return 'يرجى إدخال اسم المستخدم وكلمة المرور.';
  }

  let targetPath = '/forbidden';
  try {
    const user = await prisma.user.findUnique({ where: { username } });

    if (!user || user.password !== password) {
      return 'اسم المستخدم أو كلمة المرور غير صحيحة.';
    }

    // Merge role defaults with any custom permissions (same logic as getFullSession).
    let customPermissions: Partial<UserPermissions> = {};
    try {
      customPermissions = user.permissions ? JSON.parse(user.permissions as string) : {};
    } catch {
      customPermissions = {};
    }
    const userPermissions = {
      ...getDefaultPermissions(user.role as SessionUser['role']),
      ...customPermissions,
    } as UserPermissions;

    await loginAction({
      id: user.id,
      username: user.username,
      role: user.role as SessionUser['role'],
      permissions: userPermissions,
    });

    // --- Smart Redirect Logic ---
    const redirectTo = orderedRedirects.find(key => userPermissions[key]?.view) || null;
    targetPath = redirectTo ? permissionToPathMap[redirectTo] : '/forbidden';
  } catch (error) {
    console.error('Login failed:', error);
    return 'تعذر تسجيل الدخول حاليًا. تأكد من الاتصال بقاعدة البيانات وحاول مرة أخرى.';
  }

  // redirect() must stay outside try/catch because it works by throwing.
  revalidatePath('/', 'layout');
  redirect(targetPath);
}

export async function logout() {
    await logoutAction();
    revalidatePath('/login'); // Clears the cache for the login page
    redirect('/login');
}
