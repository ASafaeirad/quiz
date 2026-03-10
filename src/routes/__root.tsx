import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';

export const Route = createRootRouteWithContext()({
  component: () => (
    <div className="noise min-h-screen bg-background px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <Outlet />
      </div>
    </div>
  ),
});
