import type { ReactNode } from 'react';

/** A single focused card (setting a new password from an email link): no menus, slides or extras around it. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="container-x grid min-h-[calc(100dvh-72px)] place-items-center py-10">
      <div className="card w-full max-w-[460px] p-6 sm:p-8">{children}</div>
    </div>
  );
}
