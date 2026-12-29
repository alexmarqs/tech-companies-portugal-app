"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Slider } from "@/components/ui/slider";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { Loader2 } from "lucide-react";
import {
  type CSSProperties,
  type Dispatch,
  type SetStateAction,
  useCallback,
  useState,
} from "react";
import Cropper from "react-easy-crop";
import type { Area } from "react-easy-crop";
import "react-easy-crop/react-easy-crop.css";

interface ImageCropModalProps {
  open: boolean;
  imageUrl: string;
  title: string;
  description: string;
  /** Width / height of the kept part. */
  aspect?: number;
  cropShape?: "rect" | "round";
  /** Share of the width (0 to 1) small screens show: marked with two lines. */
  safeWidth?: number;
  /** Wider crops are scaled down to this many pixels. */
  maxWidth?: number;
  onClose: () => void;
  onSave: (croppedImage: Blob) => void;
  /** The file could not be read as an image. */
  onImageError: () => void;
  isSaving?: boolean;
}

/** Pick the part of an image to keep, by dragging and zooming (saves a JPEG). */
export function ImageCropModal({
  open,
  imageUrl,
  title,
  description,
  aspect = 1,
  cropShape = "rect",
  safeWidth,
  maxWidth,
  onClose,
  onSave,
  onImageError,
  isSaving = false,
}: ImageCropModalProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const onCropComplete = useCallback(
    (_croppedArea: Area, croppedAreaPixels: Area) => {
      setCroppedAreaPixels(croppedAreaPixels);
    },
    [],
  );

  const handleSave = async () => {
    if (!croppedAreaPixels) return;

    try {
      const croppedImage = await getCroppedImg(
        imageUrl,
        croppedAreaPixels,
        maxWidth,
      );
      if (croppedImage) {
        onSave(croppedImage);
      }
    } catch (e) {
      console.error("Error cropping image:", e);
      onImageError();
    }
  };

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className={aspect > 1 ? "sm:max-w-2xl" : "sm:max-w-md"}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          <CropForm
            imageUrl={imageUrl}
            aspect={aspect}
            cropShape={cropShape}
            safeWidth={safeWidth}
            onImageError={onImageError}
            crop={crop}
            zoom={zoom}
            setCrop={setCrop}
            setZoom={setZoom}
            onCropComplete={onCropComplete}
            isSaving={isSaving}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="gap-4 p-6">
        <DrawerHeader className="p-0">
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
        </DrawerHeader>
        <CropForm
          imageUrl={imageUrl}
          aspect={aspect}
          cropShape={cropShape}
          safeWidth={safeWidth}
          onImageError={onImageError}
          crop={crop}
          zoom={zoom}
          setCrop={setCrop}
          setZoom={setZoom}
          onCropComplete={onCropComplete}
          isSaving={isSaving}
        />
        <DrawerFooter className="p-0">
          <Button type="button" onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save"
            )}
          </Button>
          <DrawerClose asChild>
            <Button type="button" variant="outline" disabled={isSaving}>
              Cancel
            </Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area,
  maxWidth = pixelCrop.width,
): Promise<Blob | null> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return null;
  }

  const scale = Math.min(1, maxWidth / pixelCrop.width);
  canvas.width = Math.round(pixelCrop.width * scale);
  canvas.height = Math.round(pixelCrop.height * scale);

  // JPEG has no transparency: without this, see-through parts turn black.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = "high";

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      resolve(blob);
    }, "image/jpeg");
  });
}

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.setAttribute("crossOrigin", "anonymous");
    image.src = url;
  });
}

interface CropFormProps {
  imageUrl: string;
  aspect: number;
  cropShape: "rect" | "round";
  safeWidth?: number;
  onImageError: () => void;
  crop: {
    x: number;
    y: number;
  };
  zoom: number;
  setCrop: Dispatch<
    SetStateAction<{
      x: number;
      y: number;
    }>
  >;
  setZoom: Dispatch<SetStateAction<number>>;
  onCropComplete: (croppedArea: Area, croppedAreaPixels: Area) => void;
  isSaving: boolean;
}

const SAFE_LINES_CLASS =
  "before:absolute before:inset-y-0 before:inset-x-(--safe-inset) before:border-x-2 before:border-dashed before:border-white/90 before:content-['']";

const CropForm = ({
  imageUrl,
  aspect,
  cropShape,
  safeWidth,
  onImageError,
  crop,
  zoom,
  setCrop,
  setZoom,
  onCropComplete,
  isSaving,
}: CropFormProps) => {
  return (
    <>
      <div className="relative h-80 w-full bg-muted rounded-md overflow-hidden">
        <Cropper
          image={imageUrl}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          cropShape={cropShape}
          // A wide frame spans the window, whatever the image's shape.
          objectFit={aspect > 1 ? "horizontal-cover" : "contain"}
          mediaProps={{ onError: onImageError }}
          classes={{ cropAreaClassName: safeWidth ? SAFE_LINES_CLASS : "" }}
          style={{
            cropAreaStyle: {
              "--safe-inset": `${((1 - (safeWidth ?? 1)) / 2) * 100}%`,
            } as CSSProperties,
          }}
          showGrid={false}
          onCropChange={setCrop}
          onCropComplete={onCropComplete}
          onZoomChange={setZoom}
        />
      </div>

      <div>
        <label htmlFor="zoom-slider" className="mb-4 block text-sm font-medium">
          Zoom
        </label>
        <Slider
          id="zoom-slider"
          min={1}
          max={3}
          step={0.1}
          value={[zoom]}
          onValueChange={(value) => setZoom(value[0] ?? 1)}
          className="w-full cursor-grab active:cursor-grabbing"
          disabled={isSaving}
        />
      </div>
    </>
  );
};
