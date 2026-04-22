import { UploadCloud, FileText } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

type UploadDropzoneProps = {
  onFileSelect: (file: File | null) => void;
  selectedFile: File | null;
  progress?: number;
  isUploading?: boolean;
  onUpload: () => void;
};

export function UploadDropzone({ onFileSelect, selectedFile, progress, isUploading, onUpload }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const fileLabel = useMemo(() => {
    if (!selectedFile) {
      return 'Drop a PDF or DOCX file here';
    }
    return `${selectedFile.name} • ${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`;
  }, [selectedFile]);

  return (
    <Card
      className={cn(
        'border-dashed text-center transition',
        dragActive ? 'border-accent bg-sky-50/60 dark:bg-emerald-950/20' : '',
      )}
      onDragOver={(event) => {
        event.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragActive(false);
        const file = event.dataTransfer.files[0] ?? null;
        onFileSelect(file);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx"
        className="hidden"
        onChange={(event) => onFileSelect(event.target.files?.[0] ?? null)}
      />

      <div className="flex flex-col items-center gap-4 py-6">
        <div className="rounded-full bg-sky-100 p-4 text-sky-700 dark:bg-emerald-500/20 dark:text-emerald-300">
          {selectedFile ? <FileText size={28} /> : <UploadCloud size={28} />}
        </div>
        <div>
          <p className="text-base font-medium text-foreground">{fileLabel}</p>
          <p className="mt-2 text-sm text-muted">Accepted formats: .pdf, .docx</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="secondary" onClick={() => inputRef.current?.click()}>
            Choose file
          </Button>
          <Button onClick={onUpload} disabled={!selectedFile || isUploading}>
            {isUploading ? 'Uploading...' : 'Upload & Index'}
          </Button>
        </div>
        {typeof progress === 'number' ? (
          <div className="w-full max-w-md">
            <div className="flex items-center justify-between text-sm text-muted">
              <span>Upload progress</span>
              <span>{progress}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 dark:from-emerald-500 dark:to-lime-400"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
