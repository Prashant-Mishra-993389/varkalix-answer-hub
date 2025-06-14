
import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, MessageSquare, History, Settings, PanelLeft } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';

const menuItems = [
  { title: 'Home', url: '/', icon: Home },
  { title: 'Chat', url: '/chat', icon: MessageSquare }, // Assuming /chat will be the main chat interface
  { title: 'History', url: '/history', icon: History },
  { title: 'Settings', url: '/settings', icon: Settings },
];

const AppSidebar = () => {
  const { open, toggleSidebar } = useSidebar();
  const location = useLocation();
  const currentPath = location.pathname;

  const isActive = (path: string) => {
    if (path === '/') return currentPath === path;
    return currentPath.startsWith(path);
  };

  return (
    <Sidebar
      variant="sidebar"
      collapsible="icon"
      className="border-r bg-muted/40"
    >
      <SidebarHeader className="p-4 flex justify-between items-center">
        {!open && (
           <img src="/logo-icon.svg" alt="Varkalix AI" className="h-8 w-8" />
        )}
        {open && (
          <img src="/logo-full.svg" alt="Varkalix AI" className="h-8" />
        )}
        {/* Updated SidebarTrigger usage: removed onClick from child Button */}
        <SidebarTrigger asChild className="hidden md:flex">
           <Button variant="ghost" size="icon"> {/* onClick={toggleSidebar} removed */}
            <PanelLeft className="h-5 w-5" />
          </Button>
        </SidebarTrigger>
      </SidebarHeader>
      <SidebarContent className="flex-1 p-2">
        <SidebarMenu>
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton
                asChild
                isActive={isActive(item.url)}
                tooltip={open ? undefined : item.title}
                className="justify-start"
              >
                <NavLink to={item.url}>
                  <item.icon className="h-5 w-5 mr-3" />
                  {open && <span className="truncate">{item.title}</span>}
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-4">
        {/* User profile or other footer items can go here */}
        {open && <p className="text-xs text-muted-foreground">© 2025 Varkalix</p>}
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
