
import React from 'react';
import { PlusCircle, MessageSquare, UserCircle, Settings, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
  SidebarGroup,
  SidebarGroupLabel,
  useSidebar,
} from '@/components/ui/sidebar'; // Assuming this is the correct path
import { ChatSession } from '@/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface AppSidebarProps {
  chatSessions: ChatSession[];
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  activeChatId: string | null;
}

const AppSidebar: React.FC<AppSidebarProps> = ({ chatSessions, onNewChat, onSelectChat, activeChatId }) => {
  const { state } = useSidebar(); // 'expanded' or 'collapsed'

  return (
    <Sidebar
      className={state === 'collapsed' ? "w-16" : "w-72"}
      collapsible={true} // default is offcanvas, we want it to be able to collapse to icon only
    >
      <SidebarHeader className="p-4 flex items-center justify-between">
        {state === 'expanded' && <h1 className="text-xl font-semibold text-foreground">Varkalix AI</h1>}
        {/* SidebarTrigger will be in Layout.tsx for global access */}
      </SidebarHeader>
      <SidebarContent className="flex flex-col p-2">
        <Button variant="default" className="w-full mb-4" onClick={onNewChat}>
          <PlusCircle className={`mr-2 h-5 w-5 ${state === 'collapsed' ? 'mr-0' : ''}`} />
          {state === 'expanded' && 'New Chat'}
        </Button>
        
        <SidebarGroup>
          <SidebarGroupLabel className={state === 'collapsed' ? 'hidden' : ''}>Recent Chats</SidebarGroupLabel>
          <ScrollArea className="flex-1" style={{ height: 'calc(100vh - 300px)'}}> {/* Adjust height as needed */}
            <SidebarMenu>
              {chatSessions.map((session) => (
                <SidebarMenuItem key={session.id}>
                  <SidebarMenuButton
                    onClick={() => onSelectChat(session.id)}
                    isActive={session.id === activeChatId}
                    tooltip={state === 'collapsed' ? session.title : undefined}
                  >
                    <MessageSquare className={`mr-2 h-5 w-5 ${state === 'collapsed' ? 'mr-0' : ''}`} />
                    {state === 'expanded' && <span className="truncate">{session.title}</span>}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </ScrollArea>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-2 mt-auto">
        <SidebarSeparator className="my-2" />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip={state === 'collapsed' ? 'User Profile' : undefined}>
              <Avatar className={`h-8 w-8 ${state === 'collapsed' ? '' : 'mr-2'}`}>
                <AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
                <AvatarFallback>CN</AvatarFallback>
              </Avatar>
              {state === 'expanded' && <span className="font-medium">User Name</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip={state === 'collapsed' ? 'Settings' : undefined}>
              <Settings className={`mr-2 h-5 w-5 ${state === 'collapsed' ? 'mr-0' : ''}`} />
              {state === 'expanded' && 'Settings'}
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip={state === 'collapsed' ? 'Log Out' : undefined}>
              <LogOut className={`mr-2 h-5 w-5 ${state === 'collapsed' ? 'mr-0' : ''}`} />
              {state === 'expanded' && 'Log Out'}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
