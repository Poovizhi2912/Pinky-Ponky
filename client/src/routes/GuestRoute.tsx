import { Navigate, Outlet, useSearchParams } from 'react-router-dom';
import { useAuth } from '../stores/authStore';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const GuestRoute = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/';

  if (isLoading) {
    return (
      <div className="route-loader">
        <LoadingSpinner size="lg" label="Loading..." />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={redirectPath} replace />;
  }

  return <Outlet />;
};
