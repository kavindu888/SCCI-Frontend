import { useEffect, useState, useMemo } from 'react';
import { decodeUser, getToken } from '@/lib/auth';
import { hasPermission, hasRole, ROLES } from '@/lib/permissions';

// Returns the decoded user plus `can(permission)` and role-based helpers.
export function useCurrentUser() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setTick((t) => t + 1);
    window.addEventListener('auth-user-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('auth-user-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const token = getToken();
  return useMemo(() => {
    const user = decodeUser(token);
    return {
      user,
      can: (permission) => hasPermission(user, permission),
      hasRole: (...roles) => hasRole(user, ...roles),
      isSuperAdmin: () => hasRole(user, ROLES.SUPER_ADMIN),
      isAdmin: () => hasRole(user, ROLES.ADMIN, ROLES.SUPER_ADMIN),
      isExecutive: () => hasRole(user, ROLES.CHAMBER_EXECUTIVE, ROLES.SUPER_ADMIN),
      isFinance: () => hasRole(user, ROLES.FINANCE_OFFICER, ROLES.SUPER_ADMIN),
    };
  }, [token, tick]);
}
