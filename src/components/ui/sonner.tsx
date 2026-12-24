import { Toaster as Sonner } from "sonner";
import { StatusIcon } from "@/components/status-icon";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      closeButton
      duration={3600}
      icons={{
        success: <StatusIcon kind="success" className="size-7" />,
        error: <StatusIcon kind="error" className="size-7" />,
        warning: <StatusIcon kind="warning" className="size-7" />,
        info: <StatusIcon kind="info" className="size-7" />,
      }}
      richColors
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
