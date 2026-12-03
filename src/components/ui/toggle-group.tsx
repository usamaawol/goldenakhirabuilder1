import * as React from "react";
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group";
import { type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { toggleVariants } from "@/components/ui/toggleVariants";

type ToggleGroupRootProps = (
  | ToggleGroupPrimitive.ToggleGroupSingleProps
  | ToggleGroupPrimitive.ToggleGroupMultipleProps
) &
  VariantProps<typeof toggleVariants>;

const ToggleGroupContext = React.createContext<VariantProps<typeof toggleVariants>>({
  size: "default",
  variant: "default",
});

const ToggleGroup = React.forwardRef<React.ElementRef<typeof ToggleGroupPrimitive.Root>, ToggleGroupRootProps>(
  ({ className, variant, size, children, ...props }, ref) => {
    const rootClassName = cn("flex items-center justify-center gap-1", className);
    const content = <ToggleGroupContext.Provider value={{ variant, size }}>{children}</ToggleGroupContext.Provider>;

    if (props.type === "single") {
      return (
        <ToggleGroupPrimitive.Root ref={ref} className={rootClassName} {...props}>
          {content}
        </ToggleGroupPrimitive.Root>
      );
    }

    return (
      <ToggleGroupPrimitive.Root ref={ref} className={rootClassName} {...props}>
        {content}
      </ToggleGroupPrimitive.Root>
    );
  },
);

ToggleGroup.displayName = ToggleGroupPrimitive.Root.displayName;

const ToggleGroupItem = React.forwardRef<
  React.ElementRef<typeof ToggleGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item> & VariantProps<typeof toggleVariants>
>(({ className, children, variant, size, value, ...props }, ref) => {
  const context = React.useContext(ToggleGroupContext);

  return (
    <ToggleGroupPrimitive.Item
      value={value}
      ref={ref}
      className={cn(
        toggleVariants({
          variant: context.variant || variant,
          size: context.size || size,
        }),
        className,
      )}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  );
});

ToggleGroupItem.displayName = ToggleGroupPrimitive.Item.displayName;

export { ToggleGroup, ToggleGroupItem };
