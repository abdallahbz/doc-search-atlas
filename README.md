# Document Search Atlas

Document Search Atlas is a document ingestion and search app. Add text, a web page URL, or a PDF/DOCX file, then search the indexed content using semantic and keyword relevance. The app also includes a dataset viewer and optional Google search indexing.

## Services

- **Frontend:** React, TypeScript, and Vite, served by Nginx at `http://localhost:8080`
- **API:** FastAPI at `http://localhost:8000` (`/docs` for interactive API documentation)
- **Vector database:** Qdrant at `http://localhost:6333`
- **Search:** Sentence Transformers embeddings combined with TF-IDF keyword scores

Docker Compose runs all three services on a shared network. The frontend sends API calls through Nginx, so the browser only needs to reach the frontend. On first startup, the API downloads and initializes the sentence-transformer model; this can take a few minutes.

## Requirements

- Docker Desktop or Docker Engine with the Docker Compose plugin
- Git, to clone the repository

Node.js and Python are not required for the Docker Compose setup.

## Start the app

Clone the repository and enter its directory:

```powershell
git clone https://github.com/abdallahbz/doc-search-atlas.git
cd doc-search-atlas
```

Build and start the frontend, API, and Qdrant:

```powershell
docker compose up --build
```

Open [http://localhost:8080](http://localhost:8080). The API docs are at [http://localhost:8000/docs](http://localhost:8000/docs), and Qdrant is at [http://localhost:6333](http://localhost:6333).

To run the services in the background:

```powershell
docker compose up --build -d
```

View service logs with `docker compose logs -f`; add a service name, such as `backend`, to view only that service. Stop the services with:

```powershell
docker compose down
```

## Optional: Google search indexing

The Google index feature uses the Serper API. Create a `.env` file in the repository root and add your Serper API key:

```env
X_API_KEY=your_serper_api_key
```

Then recreate the services so the API receives the key:

```powershell
docker compose up --build -d
```

Google indexing is optional; ingestion and search within your documents do not require this key.

## Features

- **Search:** Find documents and adjust the semantic/keyword balance and result limit. Browser speech recognition is available where supported.
- **Ingest:** Add text, scrape a web page URL, or upload PDF and DOCX files.
- **Dataset:** Browse, filter, and page through indexed documents and snippets.
- **Google index:** Search the web through Serper and try to index matching pages. Requires `X_API_KEY`.

Documents are split into overlapping text chunks before indexing. Very short chunks may be skipped.

## Data persistence

Compose creates named volumes for Qdrant's index data, uploaded files, and the downloaded model cache. These volumes survive container recreation and `docker compose down`.

To remove the containers and permanently delete those volumes and their data, run:

```powershell
docker compose down --volumes
```

The API's `/clear` endpoint also deletes and recreates the search collection, removing indexed content.

## Local development (optional)

For frontend development with Vite's live reload, start Qdrant and the API through Compose:

```powershell
docker compose up qdrant backend
```

Then, in another terminal, run the frontend from the repository root:

```powershell
npm ci
npm run dev
```

Open the Vite URL, usually `http://localhost:5173`. The frontend's development API base defaults to `http://localhost:8000`. To change it, set `VITE_API_BASE_URL` in a root `.env.local` file. The API's Qdrant URL is set by Compose to `http://qdrant:6333`.

Build the production frontend locally with:

```powershell
npm run build
```

## Configuration

| Variable | Used by | Default | Purpose |
| --- | --- | --- | --- |
| `X_API_KEY` | API | unset | Serper API key for Google search indexing |
| `QDRANT_URL` | API | `http://localhost:6333` outside Compose | Qdrant connection URL. Compose sets this to `http://qdrant:6333`. |
| `VITE_API_BASE_URL` | Frontend build | `http://localhost:8000` | API base URL. Compose sets this to `/api` and Nginx proxies requests to the API. |

