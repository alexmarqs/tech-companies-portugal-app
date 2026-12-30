"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Button,
  type ButtonProps,
  buttonVariants,
} from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

/** A button that asks for confirmation before running `onConfirm`. */
export const ConfirmButton = ({
  label,
  icon,
  title,
  description,
  confirmLabel,
  isPending,
  onConfirm,
  variant = "outline",
  destructive = true,
  className,
}: {
  label: string;
  icon?: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  isPending: boolean;
  onConfirm: () => void;
  variant?: ButtonProps["variant"];
  /** Styles the confirm action as destructive. */
  destructive?: boolean;
  className?: string;
}) => (
  <AlertDialog>
    <AlertDialogTrigger asChild>
      <Button
        variant={variant}
        size="sm"
        className={className}
        disabled={isPending}
      >
        {isPending ? <Loader2 className="animate-spin" /> : icon}
        {label}
      </Button>
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction
          className={
            destructive ? buttonVariants({ variant: "destructive" }) : undefined
          }
          onClick={onConfirm}
        >
          {confirmLabel}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
