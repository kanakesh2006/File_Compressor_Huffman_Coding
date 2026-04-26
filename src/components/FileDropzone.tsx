import { useCallback, useRef, useState } from "react";
import { Upload, FileIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileDropzoneProps {
  onFile: (file: File) => void;
  disabled?: boolean;
}

export const FileDropzone = ({ onFile, disabled }: FileDropzoneProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const file = files[0];
      setFileName(file.name);
      onFile(file);
    },
    [onFile]
  );

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (disabled) return;
        handleFiles(e.dataTransfer.files);
      }}
      onClick={() => !disabled && inputRef.current?.click()}
      className={cn(
        "relative cursor-pointer rounded-xl border-2 border-dashed transition-all duration-200",
        "flex flex-col items-center justify-center gap-3 p-10 text-center",
        "bg-card/50 backdrop-blur-sm hover:bg-card",
        isDragging
          ? "border-primary bg-primary/5 scale-[1.01]"
          : "border-border hover:border-primary/60",
        disabled && "cursor-not-allowed opacity-60"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
        disabled={disabled}
      />
      <div
        className={cn(
          "flex h-14 w-14 items-center justify-center rounded-full",
          "bg-primary/10 text-primary transition-transform",
          isDragging && "scale-110"
        )}
      >
        {fileName ? <FileIcon className="h-6 w-6" /> : <Upload className="h-6 w-6" />}
      </div>
      <div>
        <p className="font-medium text-foreground">
          {fileName ?? "Drop a file here or click to browse"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Any file type — text, images, binaries
        </p>
      </div>
    </div>
  );
};
