import React from "react";
import { OrientationGuard } from "@/components/ui/OrientationGuard";
type AppLayoutProps = {
  children: React.ReactNode;
  container?: boolean;
  className?: string;
  contentClassName?: string;
};
export function AppLayout({ children, container = false, className, contentClassName }: AppLayoutProps): JSX.Element {
  return (
    <>
      <OrientationGuard />
      {/* Main Content Wrapper with Safe Area Support */}
      <div className={`h-safe w-full overflow-hidden flex flex-col pt-safe pb-safe ${className || ''}`}>
        {container ? (
          <div className={"flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-8 overflow-y-auto" + (contentClassName ? ` ${contentClassName}` : "")}>
            {children}
          </div>
        ) : (
          children
        )}
      </div>
    </>
  );
}