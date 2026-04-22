from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from search_engine import SearchEngine, SearchResult
from typing import Optional
import requests
import trafilatura
from models import SearchQuery, IngestRequest, Document, GoogleQueryRequest, TextUpload, URLIngestRequest
import uuid
import os
import fitz
from docx import Document as DocxDocument
from io import BytesIO
from dotenv import load_dotenv
from dataclasses import replace
from fastapi.staticfiles import StaticFiles
from collections import defaultdict


load_dotenv()
SERPER_ENDPOINT = "https://google.serper.dev/search"
X_API_KEY = os.environ.get("X_API_KEY")
SERPER_HEADERS = {
        'X-API-KEY': X_API_KEY,
        'Content-Type': 'application/json'
}


app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

engine = SearchEngine("doc_search")

def google_search(query: str) -> list[dict[str, str]]:
    payload = { "q": query }
    response = requests.post(SERPER_ENDPOINT, headers=SERPER_HEADERS, json=payload)
    response.raise_for_status()
    return response.json().get("organic")

def scrape_url(url: str) -> tuple[Optional[str], str]:
    try:
        response = requests.get(
                url,
                timeout=10,
                headers={"User-Agent": "Mozilla/5.0"}
            )

        response.raise_for_status()
        html = response.text
        text = trafilatura.extract(html)
        title = trafilatura.extract_metadata(html).title
        if not text:
            raise HTTPException(
                status_code=400,
                detail=f"Could not extract text from URL '{url}'"
            )
        
        return title, text

    except requests.RequestException as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to fetch URL: {str(e)}"
        )
    
def extract_from_bytes(filename: str, content: bytes):
    if filename.endswith(".docx"):
        doc = DocxDocument(BytesIO(content))
        text = "\n".join([p.text for p in doc.paragraphs])
        title = doc.paragraphs[0].text if doc.paragraphs else filename

    elif filename.endswith(".pdf"):
        pdf = fitz.open(stream=content, filetype="pdf")
        text = ""
        for page in pdf:
            text += str(page.get_text())
        title = filename
    else:
        raise ValueError("Unsupported file type")

    return title, text


@app.get("/")
def read_root():
    return {"Hello": "World"}



@app.post("/search")
def search(payload: SearchQuery) -> list[SearchResult]:
    results = engine.search(payload.query, payload.alpha, payload.limit)
    return results

def scrape(payload: IngestRequest) -> dict[str, str]:
    if not payload.url and not payload.text:
        raise HTTPException(
            status_code=400,
            detail="Provide either 'url' or 'text'"
        )
    
    title = payload.title
    text = payload.text
    if payload.url:
        extracted_title, text = scrape_url(str(payload.url))
        if extracted_title:
            title = extracted_title
    else:
        text = text.strip() #type:ignore
        if not text:
            raise HTTPException(
                status_code=400,
                detail="Text cannot be empty"
            )
        if not title:
            title = text[:20] + "..."

    document = Document(
        id = str(uuid.uuid4()),
        title= title, #type:ignore
        text= text,
        url= str(payload.url) if payload.url else None
    )
    engine.insert_data(document)

    return {
        "status": "success",
        "doc_id": document.id,
        "title" : document.title
    }

@app.post("/search-and-index")
def search_and_index(payload: GoogleQueryRequest):
    try:
        results = google_search(payload.query)
        n = 0
        for result in results:
            try:
                _, text = scrape_url(result["link"])
            except Exception as e:
                print(str(e))
                continue
            doc = Document(
                id = str(uuid.uuid4()),
                title=result["title"],
                url=result["link"],
                text=text
            )
            engine.insert_data(doc)
            n += 1

        return {
            "status": "success",
            "nb_docs_added": n
        }

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    try:
        content = await file.read()
        file_name = str(file.filename)
        # Extract
        title, text = extract_from_bytes(file_name, content)

        # Save file
        file_path = os.path.join(UPLOAD_DIR, file_name)
        with open(file_path, "wb") as f:
            f.write(content)

        # Create document
        doc = Document(
            id=str(uuid.uuid4()),
            title=title,
            text=text,
            url=f'http://127.0.0.1:8000/uploads/{file_name}'
        )

        engine.insert_data(doc)

        return {
            "status": "success",
            "filename": file.filename,
            "path": doc.url
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@app.get("/clear")
def clear_data():
    engine.clear_collection()
    return {"status": "success"}

@app.post("/ingest/text")
def add_text(payload: TextUpload):
    document = Document(
        id= str(uuid.uuid4()),
        title=payload.title,
        text=payload.content,
        parent_id=str(uuid.uuid4())
    )
    engine.insert_data(document)

    return {
        "status": "success",
        "doc_id" : document.id
    }

@app.post("/ingest/url")
def add_from_url(payload: URLIngestRequest):
    url = str(payload.url)
    title, text = scrape_url(url)
    if not title:
        title = text[:20]
    document = Document(
        id=str(uuid.uuid4()),
        title=title,
        text=text,
        url=url
    )
    engine.insert_data(document)
    return {
        "status": "success",
        "doc_id": document.id
    }

@app.get("/data")
def get_data():
    docs = defaultdict(lambda: {
        "id": None,
        "title": None,
        "url": None,
        "text_parts": []
    })
    for item in engine.data:
        doc_id = item.parent_id
        docs[doc_id]["id"] = item.id
        docs[doc_id]["title"] = item.title
        docs[doc_id]["url"] = item.url
        docs[doc_id]["text_parts"].append(item.text)

    result = []
    for doc in docs.values():
        result.append({
            "id": doc["id"],
            "title": doc["title"],
            "url": doc["url"],
            "text": " ".join(doc["text_parts"])
        })

    return result

@app.get("/snippets")
def get_snippets():
    result = []
    for page in engine.data:
        snippet = " ".join(page.text.split()[:20]) + "..."
        
        new_page = replace(page, text=snippet)
        result.append(new_page)
    
    return result