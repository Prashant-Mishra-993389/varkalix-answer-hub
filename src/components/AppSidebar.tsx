
import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, MessageSquare, Calendar, Mail, FileText, Settings, PanelLeft } from 'lucide-react';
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
  { title: 'Chat', url: '/chat', icon: MessageSquare },
  { title: 'Calendar', url: '/calendar', icon: Calendar },
  { title: 'Mail', url: '/mail', icon: Mail },
  { title: 'Files', url: '/files', icon: FileText },
  { title: 'Settings', url: '/settings', icon: Settings },
];

const AppSidebar = () => {
  const { open } = useSidebar();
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
      className="border-r bg-muted/40 backdrop-blur-sm"
    >
      <SidebarHeader className="p-4 flex justify-between items-center">
        {!open && (
          <div className="profile-avatar">R</div>
        )}
        {open && (
          <div className="profile-info">
            <div className="profile-avatar">R</div>
            <span className="profile-name">Raf Redw</span>
          </div>
        )}
        <SidebarTrigger asChild className="hidden md:flex">
          <Button variant="ghost" size="icon">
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
                <NavLink to={item.url} className={({ isActive }) => 
                  isActive ? "sidebar-nav-item active" : "sidebar-nav-item"
                }>
                  <item.icon className="h-5 w-5" />
                  {open && <span className="truncate">{item.title}</span>}
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-4">
        {open && <p className="text-xs text-muted-foreground">© 2025 Varkalix</p>}
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
