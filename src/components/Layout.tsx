
import React from 'react';
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import AppSidebar from '@/components/AppSidebar';
import { PanelLeft } from 'lucide-react';
import { Button } from '@/components/ui/button'; // Import Button

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex flex-col flex-1">
          <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b bg-background/80 backdrop-blur-lg px-4 md:px-6">
            <SidebarTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <PanelLeft className="h-6 w-6" />
                <span className="sr-only">Toggle Sidebar</span>
              </Button>
            </SidebarTrigger>
            {/* Header content can be added here later, e.g., page title or user menu */}
             <div className="flex-1">
              <h1 className="text-xl font-semibold ml-2">Varkalix AI</h1>
            </div>
          </header>
          <SidebarInset> {/* Replaces main tag for proper sidebar integration */}
            <div className="flex-1 p-4 md:p-6">
              {children}
            </div>
          </SidebarInset>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Layout;

