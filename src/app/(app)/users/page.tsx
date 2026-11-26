
import { prisma } from '@/lib/prisma';
import UsersClientPage from './client-page';
import { getFullSession } from '@/lib/session';

export default async function UsersPage() {
  const session = await getFullSession();
  
  const users = await prisma.user.findMany({
    where: {
      // Exclude developers from the list for non-developer users
      role: {
        not: 'DEVELOPER'
      }
    },
    orderBy: { role: 'asc' },
  });

  // The permissions need to be parsed from string to JSON before being passed to the client component
  // Never send password hashes to the client.
  const usersWithParsedPermissions = users.map(({ password: _password, ...user }) => {
      let permissions: unknown = null;
      try {
          permissions = user.permissions ? JSON.parse(user.permissions as string) : null;
      } catch {
          permissions = null;
      }
      return { ...user, role: user.role as 'ADMIN' | 'MANAGER' | 'STAFF', permissions };
  });

  return (
    <>
        <UsersClientPage users={usersWithParsedPermissions} />
    </>
  );
}
