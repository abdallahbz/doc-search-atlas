import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './sidebar';

export function AppLayout() {
  const location = useLocation();

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-4 px-4 py-4 lg:flex-row lg:px-6">
        <Sidebar />
        <main className="min-h-[calc(100vh-2rem)] flex-1 overflow-hidden rounded-[28px] border border-border/60 bg-panel/80 shadow-soft backdrop-blur-xl">
          <div className="h-full overflow-y-auto p-4 md:p-6">
            <div key={location.pathname} className="section-transition">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
