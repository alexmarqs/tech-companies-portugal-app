import { cn } from "@/lib/utils";
import Image from "next/image";
import type { ReactNode } from "react";
import emptyImage from "../../public/assets/images/empty.png";

type EmptyStateProps = {
  title: string;
  description?: string;
  imagePath?: string;
  className?: string;
  children?: ReactNode;
};

export const EmptyState = ({
  title,
  description,
  imagePath,
  className,
  children,
}: EmptyStateProps) => {
  return (
    <div
      className={cn(
        "flex w-full flex-1 flex-col items-center justify-center gap-2",
        className,
      )}
    >
      <Image
        src={imagePath || emptyImage}
        height="100"
        width="100"
        className="h-auto w-auto"
        alt="Empty"
      />
      <p className="text-center">{title}</p>
      {description && (
        <p className="text-md text-center text-muted-foreground">
          {description}
        </p>
      )}
      {children}
    </div>
  );
};
