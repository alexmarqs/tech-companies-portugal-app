"use client";

import {
  COVER_ASPECT,
  COVER_PHONE_ASPECT,
  CompanyCover,
} from "@/components/companies/CompanyCover";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Input } from "@/components/ui/input";
import {
  useUpdateCompany,
  useUploadCompanyCover,
} from "@/hooks/company-members";
import type { EditableCompany } from "@/lib/api/companies";
import { IMAGE_FILE_TYPES, getImageFileError } from "@/lib/company-members";
import { ImageUp, Link2, Loader2, Trash2 } from "lucide-react";
import { type SubmitEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ImageCropModal } from "../ImageCropModal";

const COVER_WIDTH = 1600;
const COVER_HEIGHT = COVER_WIDTH / COVER_ASPECT;

/**
 * The header image of the company's page: upload a file or link to an image.
 * Each action saves at once (it is not part of the listing form below).
 * Without a cover the page shows a generated wash.
 */
export const CompanyCoverEditor = ({
  company,
}: {
  company: EditableCompany;
}) => {
  const fileInput = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState("");
  const [showLink, setShowLink] = useState(false);
  // The picked file, open in the crop window until saved or cancelled.
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  useEffect(
    () => () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    },
    [imageUrl],
  );

  const onError = (error: Error) => toast.error(error.message);
  const { mutate: upload, isPending: isUploading } = useUploadCompanyCover({
    onSuccess: () => {
      setImageUrl(null);
      toast.success("Cover updated");
    },
    // The crop window stays open to try again.
    onError,
  });
  const { mutate: update, isPending: isUpdating } = useUpdateCompany({
    onSuccess: (updated) => {
      setLink("");
      setShowLink(false);
      toast.success(updated.coverUrl ? "Cover updated" : "Cover removed");
    },
    onError: (error) =>
      toast.error(error.details?.[0]?.message ?? error.message),
  });
  const isPending = isUploading || isUpdating;

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const problem = getImageFileError(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    setImageUrl(URL.createObjectURL(file));
  };

  const handleSaveCrop = (image: Blob) =>
    upload({
      slug: company.slug,
      file: new File([image], "cover.jpg", { type: image.type }),
    });

  const handleLink = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const coverUrl = link.trim();
    if (!coverUrl) return;
    update({ slug: company.slug, data: { coverUrl } });
  };

  return (
    <Container variant="static" className="space-y-4 p-6">
      <div className="space-y-1">
        <h2 className="text-md">Cover image</h2>
        <p className="text-xs text-muted-foreground">
          Shown across the top of your company page. A wide image works best
          (about {COVER_WIDTH} × {COVER_HEIGHT}). Without one, the page shows a
          soft band in your logo&apos;s colour.
        </p>
      </div>

      <CompanyCover
        slug={company.slug}
        coverUrl={company.coverUrl}
        brandColor={company.brandColor}
        className="rounded-xl border border-border/60"
      />

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInput}
          type="file"
          accept={IMAGE_FILE_TYPES.join(",")}
          className="sr-only"
          aria-label="Cover image file"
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
          Upload image
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() => setShowLink((shown) => !shown)}
        >
          <Link2 />
          Use an image link
        </Button>
        {company.coverUrl && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="text-muted-foreground"
            disabled={isPending}
            onClick={() =>
              update({ slug: company.slug, data: { coverUrl: "" } })
            }
          >
            <Trash2 />
            Remove cover
          </Button>
        )}
        <span className="text-xs text-muted-foreground sm:ml-auto">
          JPEG, PNG or WebP, up to 2 MB
        </span>
      </div>

      {showLink && (
        <form onSubmit={handleLink} className="flex gap-2">
          <Input
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="https://example.com/header.jpg"
            aria-label="Image link"
            inputMode="url"
            maxLength={500}
            autoFocus
          />
          <Button
            type="submit"
            variant="outline"
            disabled={isPending || !link.trim()}
          >
            {isUpdating ? <Loader2 className="animate-spin" /> : null}
            Use link
          </Button>
        </form>
      )}

      {imageUrl && (
        <ImageCropModal
          key={imageUrl}
          open
          imageUrl={imageUrl}
          title="Position your cover"
          description="Drag and zoom to choose the part to show. Phones only show what's between the two lines."
          aspect={COVER_ASPECT}
          safeWidth={COVER_PHONE_ASPECT / COVER_ASPECT}
          maxWidth={COVER_WIDTH}
          onClose={() => setImageUrl(null)}
          onSave={handleSaveCrop}
          onImageError={() => {
            setImageUrl(null);
            toast.error("This image can't be opened. Try another one.");
          }}
          isSaving={isUploading}
        />
      )}
    </Container>
  );
};
