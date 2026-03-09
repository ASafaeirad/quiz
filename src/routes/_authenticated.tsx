import { createFileRoute, Navigate, Outlet } from '@tanstack/react-router';
import { useConvexAuth } from 'convex/react';

export const Route = createFileRoute('/_authenticated')({
  component: RouteComponent,
});

function RouteComponent() {
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (isLoading) return null;
  if (!isAuthenticated) {
    return <Navigate to="/auth" search={{ redirect: undefined }} />;
  }

  return <Outlet />;
}
