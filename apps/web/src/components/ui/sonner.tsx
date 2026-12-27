"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-right"
      closeButton
      visibleToasts={4}
      expand={false}
      gap={12}
      offset={16}
      toastOptions={{
        classNames: {
          toast:
            "group toast kame-toast !px-4 !py-3.5",
          title: "!text-sm !font-medium !leading-snug !text-foreground",
          description: "!text-sm !text-muted-foreground !leading-snug",
          actionButton:
            "kame-toast-action !h-9 max-lg:!h-11 !w-full !justify-center !rounded-sm !bg-primary !px-3 !text-sm !font-medium !text-primary-foreground sm:!ml-auto sm:!w-auto",
          cancelButton:
            "kame-toast-cancel !h-9 max-lg:!h-11 !w-full !justify-center !rounded-sm !bg-muted !px-3 !text-sm !font-medium !text-muted-foreground sm:!w-auto",
          closeButton: "kame-toast-close",
          success: "kame-toast-success",
          error: "kame-toast-error",
          warning: "kame-toast-warning",
          info: "kame-toast-info",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
