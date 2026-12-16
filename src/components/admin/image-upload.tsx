"use client";

import { useTranslations } from "next-intl";
import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { IMAGE_UPLOAD_TYPES, MAX_IMAGE_UPLOAD_BYTES } from "@/domain/images";

type UploadErrorCode = "IMAGE_TOO_LARGE" | "IMAGE_TYPE" | "IMAGE_UNREADABLE" | "UPLOAD_FAILED";

/** Sends files to `POST /api/admin/images` one by one; the server resizes them and returns their URL. */
export function useImageUpload() {
  const [uploading, setUploading] = useState(false);
  const [errorCode, setErrorCode] = useState<UploadErrorCode | null>(null);

  async function uploadOne(file: File): Promise<string | null> {
    // Checked here too, to answer at once instead of after a long upload.
    if (!(IMAGE_UPLOAD_TYPES as readonly string[]).includes(file.type)) return fail("IMAGE_TYPE");
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) return fail("IMAGE_TOO_LARGE");
    const body = new FormData();
    body.append("file", file);
    try {
      const response = await fetch("/api/admin/images", { method: "POST", body });
      const json = (await response.json().catch(() => ({}))) as { url?: string; code?: UploadErrorCode };
      if (!response.ok || !json.url) return fail(json.code ?? "UPLOAD_FAILED");
      return json.url;
    } catch {
      return fail("UPLOAD_FAILED");
    }
  }

  function fail(code: UploadErrorCode) {
    setErrorCode(code);
    return null;
  }

  async function upload(files: File[]): Promise<string[]> {
    setErrorCode(null);
    setUploading(true);
    const urls: string[] = [];
    for (const file of files) {
      const url = await uploadOne(file);
      if (url) urls.push(url);
    }
    setUploading(false);
    return urls;
  }

  return { upload, uploading, errorCode };
}

function UploadError({ code }: { code: UploadErrorCode | null }) {
  const t = useTranslations("admin.images.errors");
  if (!code) return null;
  return (
    <p role="alert" className="text-sm text-error">
      {t(code)}
    </p>
  );
}

/** A zone that accepts dropped image files and opens the file picker when clicked. */
function DropZone({
  multiple,
  disabled,
  onFiles,
  className,
  children,
  label,
}: {
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
  className: string;
  children: ReactNode;
  /** The field, read after the visible words ("Replace – Step photo"). */
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    if (!disabled) onFiles(Array.from(event.dataTransfer.files).slice(0, multiple ? undefined : 1));
  };
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        className={`${className} ${over ? "border-primary bg-primary/5" : ""}`}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        {children}
        {label && <span className="sr-only"> – {label}</span>}
      </button>
      <input
        ref={input}
        type="file"
        hidden
        accept={IMAGE_UPLOAD_TYPES.join(",")}
        multiple={multiple}
        onChange={(event) => {
          onFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
    </>
  );
}

/**
 * One photo: a preview with "Replace" and "Remove", or an empty zone to drop a file on.
 * `thumb` is the small square used next to a list item (arrival step, equipment).
 */
export function ImageField({
  label,
  value,
  onChange,
  variant = "wide",
}: {
  label: string;
  value: string | null | undefined;
  onChange: (url: string | undefined) => void;
  variant?: "wide" | "thumb";
}) {
  const t = useTranslations("admin.images");
  const { upload, uploading, errorCode } = useImageUpload();
  const id = useId();
  const box = variant === "thumb" ? "size-24 shrink-0 rounded-field" : "aspect-video w-full max-w-sm rounded-box";

  const onFiles = async (files: File[]) => {
    const [url] = await upload(files);
    if (url) onChange(url);
  };

  return (
    <div className={`flex gap-3 ${variant === "thumb" ? "items-start" : "flex-col"}`} role="group" aria-labelledby={id}>
      <span id={id} className={variant === "thumb" ? "sr-only" : "fieldset-legend p-0"}>
        {label}
      </span>
      {value ? (
        <div className={`relative overflow-hidden border border-base-300 bg-base-200 ${box}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server */}
          <img src={value} alt="" className="size-full object-cover" />
          {uploading && <span className="loading loading-spinner absolute inset-0 m-auto text-white" />}
        </div>
      ) : (
        <DropZone
          label={label}
          disabled={uploading}
          onFiles={onFiles}
          className={`grid place-items-center gap-1 border border-dashed border-base-300 bg-base-100 p-2 text-center text-xs text-muted transition-colors hover:border-primary hover:text-primary ${box}`}
        >
          {uploading ? (
            <span className="loading loading-spinner" aria-label={t("uploading")} />
          ) : (
            <span className="flex flex-col items-center gap-1">
              <Icon name="image" className="size-6" />
              {variant === "thumb" ? t("addShort") : t("dropHint")}
            </span>
          )}
        </DropZone>
      )}
      {value && (
        <div className={`flex gap-2 ${variant === "thumb" ? "flex-col" : ""}`}>
          <DropZone label={label} disabled={uploading} onFiles={onFiles} className="btn btn-sm">
            {t("replaceShort")}
          </DropZone>
          <button
            type="button"
            className="btn btn-ghost btn-sm text-error"
            aria-label={t("remove", { label })}
            onClick={() => onChange(undefined)}
          >
            {t("removeShort")}
          </button>
        </div>
      )}
      <UploadError code={errorCode} />
    </div>
  );
}

export interface GalleryPhoto {
  url: string;
  alt: { fr: string; en: string };
}

/**
 * The property's photos. The first one is the cover (guest home screen). Several files
 * can be dropped at once; each photo gets a short description for screen readers.
 */
export function PhotoGallery({
  photos,
  onChange,
  max,
}: {
  photos: GalleryPhoto[];
  onChange: (photos: GalleryPhoto[]) => void;
  max: number;
}) {
  const t = useTranslations("admin.images");
  const { upload, uploading, errorCode } = useImageUpload();

  const onFiles = async (files: File[]) => {
    const urls = await upload(files.slice(0, max - photos.length));
    if (urls.length) onChange([...photos, ...urls.map((url) => ({ url, alt: { fr: "", en: "" } }))]);
  };
  const move = (from: number, to: number) => {
    const next = [...photos];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };
  const update = (index: number, photo: GalleryPhoto) => onChange(photos.map((p, i) => (i === index ? photo : p)));

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {photos.map((photo, index) => (
          <li key={photo.url} className="flex flex-col gap-2 rounded-box border border-base-300 bg-base-100 p-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-field bg-base-200">
              {/* eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server */}
              <img src={photo.url} alt="" className="size-full object-cover" />
              {index === 0 && (
                <span className="badge badge-sm absolute top-2 left-2 border-0 bg-base-100/90">{t("cover")}</span>
              )}
            </div>
            <input
              className="input input-sm w-full"
              placeholder={t("altFr")}
              aria-label={t("altFrLabel", { number: index + 1 })}
              value={photo.alt.fr}
              onChange={(event) => update(index, { ...photo, alt: { ...photo.alt, fr: event.target.value } })}
            />
            <input
              className="input input-sm w-full"
              placeholder={t("altEn")}
              aria-label={t("altEnLabel", { number: index + 1 })}
              value={photo.alt.en}
              onChange={(event) => update(index, { ...photo, alt: { ...photo.alt, en: event.target.value } })}
            />
            <div className="flex justify-between">
              <div className="flex">
                <button
                  type="button"
                  className="btn btn-square btn-ghost btn-sm"
                  disabled={index === 0}
                  aria-label={t("moveBefore", { number: index + 1 })}
                  onClick={() => move(index, index - 1)}
                >
                  <Icon name="arrowLeft" className="size-4" />
                </button>
                <button
                  type="button"
                  className="btn btn-square btn-ghost btn-sm"
                  disabled={index === photos.length - 1}
                  aria-label={t("moveAfter", { number: index + 1 })}
                  onClick={() => move(index, index + 1)}
                >
                  <Icon name="arrowRight" className="size-4" />
                </button>
              </div>
              <button
                type="button"
                className="btn btn-square btn-ghost btn-sm text-error"
                aria-label={t("removePhoto", { number: index + 1 })}
                onClick={() => onChange(photos.filter((_, i) => i !== index))}
              >
                <Icon name="trash" className="size-4" />
              </button>
            </div>
          </li>
        ))}
        {photos.length < max && (
          <li>
            <DropZone
              multiple
              disabled={uploading}
              onFiles={onFiles}
              className="grid aspect-[4/3] w-full place-items-center rounded-box border border-dashed border-base-300 bg-base-100 p-4 text-center text-sm text-muted transition-colors hover:border-primary hover:text-primary"
            >
              {uploading ? (
                <span className="loading loading-spinner" aria-label={t("uploading")} />
              ) : (
                <span className="flex flex-col items-center gap-2">
                  <Icon name="image" className="size-7" />
                  {t("dropManyHint")}
                </span>
              )}
            </DropZone>
          </li>
        )}
      </ul>
      <p className="text-xs text-muted">{t("galleryHint", { max })}</p>
      <UploadError code={errorCode} />
    </div>
  );
}
