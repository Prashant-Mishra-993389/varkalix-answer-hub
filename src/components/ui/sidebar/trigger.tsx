
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { PanelLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSidebar } from "./context";

export const SidebarTrigger = React.forwardRef<
  HTMLButtonElement,
  Omit<React.ComponentPropsWithoutRef<typeof Button>, "asChild"> & { asChild?: boolean }
>(
  (props, ref) => {
    const {
      asChild = false,
      className: pClassName,
      children: pChildren,
      onClick: pOnClick,
      variant: pVariant,
      size: pSize,
      ...triggerProps
    } = props;

    const { toggleSidebar } = useSidebar();
    const Comp = asChild ? Slot : Button;

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
      if (pOnClick) {
        pOnClick(event as unknown as React.MouseEvent<HTMLButtonElement, MouseEvent>);
      }
      toggleSidebar();
    };

    if (asChild) {
      return (
        <Comp
          ref={ref}
          data-sidebar="trigger"
          className={pClassName}
          onClick={handleClick}
          {...triggerProps}
        >
          {pChildren}
        </Comp>
      );
    }

    const variant = pVariant ?? "ghost";
    const size = pSize ?? "icon";

    return (
      <Button
        ref={ref}
        data-sidebar="trigger"
        variant={variant}
        size={size}
        className={cn("h-7 w-7", pClassName)}
        onClick={handleClick}
        {...triggerProps}
      >
        <PanelLeft />
        <span className="sr-only">Toggle Sidebar</span>
      </Button>
    );
  }
);
SidebarTrigger.displayName = "SidebarTrigger";
