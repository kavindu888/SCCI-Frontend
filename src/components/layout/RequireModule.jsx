import { Navigate } from 'react-router-dom';
import { useFeatures } from '@/hooks/useFeatures';

// A module that is switched off has no pages: its routes go back to the dashboard.
export function RequireModule({ module, children }) {
  const { data, isLoading } = useFeatures();
  if (isLoading) return null;
  if (data?.modules?.[module] !== true) return <Navigate to="/" replace />;
  return children;
}
