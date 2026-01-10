import React from "react";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { OrientationGuard } from "@/components/ui/OrientationGuard";
type AppLayoutProps = {
  children: React.ReactNode;
  container?: boolean;
  className?: string;
  contentClassName?: string;
};
export function AppLayout({ children, container = false, className, contentClassName }: AppLayoutProps): JSX.Element {
  return (
    <SidebarProvider defaultOpen={false}>
      <OrientationGuard />
      <AppSidebar />
      <SidebarInset className={className}>
        <div className="absolute left-2 top-2 z-20 pt-safe pl-2">
          <SidebarTrigger />
        </div>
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
      </SidebarInset>
    </SidebarProvider>
  );
}