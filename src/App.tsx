import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/app-layout';
import { SearchPage } from './pages/search-page';
import { IngestPage } from './pages/ingest-page';
import { DatasetPage } from './pages/dataset-page';
import { GoogleIndexPage } from './pages/google-index-page';
import { ToastViewport } from './components/ui/toast-viewport';

export default function App() {
  return (
    <>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<SearchPage />} />
          <Route path="/ingest" element={<IngestPage />} />
          <Route path="/dataset" element={<DatasetPage />} />
          <Route path="/google-index" element={<GoogleIndexPage />} />
        </Route>
      </Routes>
      <ToastViewport />
    </>
  );
}
