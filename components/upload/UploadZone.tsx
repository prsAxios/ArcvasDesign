"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud, FileImage } from "lucide-react";

interface Props {
  onFile: (file: File) => void;
  label?: string;
  compact?: boolean;
}

export default function UploadZone({ onFile, label, compact }: Props) {
  const onDrop = useCallback(
    (accepted: File[]) => {
      if (accepted[0]) onFile(accepted[0]);
    },
    [onFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "image/jpeg": [],
      "image/png": [],
      "image/webp": [],
      "image/svg+xml": [],
      "application/pdf": [],
    },
  });

  if (compact) {
    return (
      <div
        {...getRootProps()}
        className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 py-2 text-xs text-muted transition-colors hover:border-accent hover:text-fg"
      >
        <input {...getInputProps()} />
        <UploadCloud size={14} />
        <span>{label ?? "Upload"}</span>
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={`flex w-full max-w-xl flex-col items-center gap-4 rounded-2xl border-2 border-dashed px-10 py-16 text-center transition-colors ${
        isDragActive
          ? "border-accent bg-accent/5"
          : "border-border hover:border-accent/60"
      }`}
    >
      <input {...getInputProps()} />
      <div className="rounded-full bg-accent/10 p-4 text-accent">
        <FileImage size={28} />
      </div>
      <div>
        <p className="text-base font-medium text-fg">
          Drop an image or PDF here
        </p>
        <p className="mt-1 text-sm text-muted">
          or click to browse — JPG, PNG, WEBP, SVG, PDF
        </p>
      </div>
    </div>
  );
}
