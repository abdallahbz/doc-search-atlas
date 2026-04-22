import { useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { addTextDocument, addUrlDocument, getApiErrorMessage, uploadDocument } from '../lib/api';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Button } from '../components/ui/button';
import { UploadDropzone } from '../components/ingest/upload-dropzone';
import { DebugPanel } from '../components/debug/debug-panel';
import { useUiStore } from '../stores/ui-store';

type IngestTab = 'text' | 'url' | 'file';

export function IngestPage() {
  const [activeTab, setActiveTab] = useState<IngestTab>('text');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>();
  const pushToast = useUiStore((state) => state.pushToast);

  const textMutation = useMutation({
    mutationFn: addTextDocument,
    onSuccess: () => {
      pushToast({ title: 'Document added', description: 'Raw text document indexed successfully.', tone: 'success' });
      setTitle('');
      setContent('');
    },
    onError: (error) => {
      pushToast({ title: 'Text ingestion failed', description: getApiErrorMessage(error), tone: 'error' });
    },
  });

  const urlMutation = useMutation({
    mutationFn: addUrlDocument,
    onSuccess: () => {
      pushToast({ title: 'URL indexed', description: 'The page was submitted for scraping and indexing.', tone: 'success' });
      setUrl('');
    },
    onError: (error) => {
      pushToast({ title: 'URL ingestion failed', description: getApiErrorMessage(error), tone: 'error' });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (selectedFile: File) => uploadDocument(selectedFile, setUploadProgress),
    onSuccess: () => {
      pushToast({ title: 'File uploaded', description: 'The file was uploaded and queued for indexing.', tone: 'success' });
      setFile(null);
      setUploadProgress(undefined);
    },
    onError: (error) => {
      pushToast({ title: 'Upload failed', description: getApiErrorMessage(error), tone: 'error' });
      setUploadProgress(undefined);
    },
  });

  const debugPayload = useMemo(() => {
    if (activeTab === 'text') {
      return { title, content };
    }
    if (activeTab === 'url') {
      return { url };
    }
    return file ? { fileName: file.name, size: file.size, type: file.type } : null;
  }, [activeTab, content, file, title, url]);

  return (
    <div className="grid gap-6">
      <Card className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">Document ingestion</h2>
          <p className="mt-2 text-sm text-muted">Add raw text, scrape a URL, or upload a file into your searchable corpus.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['text', 'url', 'file'] as IngestTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                activeTab === tab
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'border border-border/60 text-muted hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab === 'text' ? 'Add Text' : tab === 'url' ? 'Add URL' : 'Upload File'}
            </button>
          ))}
        </div>

        {activeTab === 'text' ? (
          <div className="grid gap-4">
            <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Document title" />
            <Textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder="Paste the full document content here..." />
            <div>
              <Button
                onClick={() => textMutation.mutate({ title, content })}
                disabled={!title.trim() || !content.trim() || textMutation.isPending}
              >
                Add Document
              </Button>
            </div>
          </div>
        ) : null}

        {activeTab === 'url' ? (
          <div className="grid gap-4">
            <Input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com/article" />
            <div>
              <Button onClick={() => urlMutation.mutate({ url })} disabled={!url.trim() || urlMutation.isPending}>
                Scrape & Index
              </Button>
            </div>
          </div>
        ) : null}

        {activeTab === 'file' ? (
          <UploadDropzone
            selectedFile={file}
            onFileSelect={setFile}
            progress={uploadProgress}
            isUploading={uploadMutation.isPending}
            onUpload={() => file && uploadMutation.mutate(file)}
          />
        ) : null}
      </Card>

      <DebugPanel
        title="Ingestion Debug"
        payload={debugPayload}
        response={textMutation.data ?? urlMutation.data ?? uploadMutation.data}
      />
    </div>
  );
}
