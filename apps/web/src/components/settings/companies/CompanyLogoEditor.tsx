"use client";

import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  useRemoveCompanyLogo,
  useUploadCompanyLogo,
} from "@/hooks/company-members";
import type { EditableCompany } from "@/lib/api/companies";
import { IMAGE_FILE_TYPES, getImageFileError } from "@/lib/company-members";
import { ImageUp, Loader2, Trash2 } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

/** The company's logo. Each action saves at once, like the cover below it. */
export const CompanyLogoEditor = ({
  company,
}: {
  company: EditableCompany;
}) => {
  const fileInput = useRef<HTMLInputElement>(null);

  const onError = (error: Error) => toast.error(error.message);
  const { mutate: upload, isPending: isUploading } = useUploadCompanyLogo({
    onSuccess: () => toast.success("Logo updated"),
    onError,
  });
  const { mutate: remove, isPending: isRemoving } = useRemoveCompanyLogo({
    onSuccess: () => toast.success("Logo removed"),
    onError,
  });
  const isPending = isUploading || isRemoving;

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const problem = getImageFileError(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    upload({ slug: company.slug, file });
  };

  return (
    <Container variant="static" className="space-y-4 p-6">
      <div className="space-y-1">
        <h2 className="text-md">Logo</h2>
        <p className="text-xs text-muted-foreground">
          Shown next to your company&apos;s name everywhere on the site. A
          square image works best.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <CompanyLogo
          name={company.name}
          logoUrl={company.logoUrl}
          className="size-16 rounded-xl text-lg"
        />
        <input
          ref={fileInput}
          type="file"
          accept={IMAGE_FILE_TYPES.join(",")}
          className="sr-only"
          aria-label="Logo file"
          onChange={(event) => {
            handleFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <Button
          type="button"
          size="sm"
          disabled={isPending}
          onClick={() => fileInput.current?.click()}
        >
          {isUploading ? <Loader2 className="animate-spin" /> : <ImageUp />}
          {company.logoUrl ? "Replace logo" : "Upload logo"}
        </Button>
        {company.logoUrl && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="text-muted-foreground"
            disabled={isPending}
            onClick={() => remove({ slug: company.slug })}
          >
            {isRemoving ? <Loader2 className="animate-spin" /> : <Trash2 />}
            Remove logo
          </Button>
        )}
        <span className="text-xs text-muted-foreground sm:ml-auto">
          JPEG, PNG or WebP, up to 2 MB
        </span>
      </div>
    </Container>
  );
};
