from dataclasses import dataclass
from pydantic import BaseModel, HttpUrl, Field
from typing import Optional

@dataclass
class Document:
    id: str
    title: str
    text: str
    url: Optional[str] = None
    parent_id: Optional[str] = None
    chunk_index: Optional[int] = None

class SearchResult(BaseModel):
    doc_id: str
    title: str
    header: str
    score: float
    term_scores: dict[str, float]
    url: Optional[str] = None

class SearchQuery(BaseModel):
    query: str
    limit: int = Field(default=15, ge=10, le=100)
    alpha: float = Field(default=.7, ge=0, le=1)

class IngestRequest(BaseModel):
    url: Optional[HttpUrl] = None
    text: Optional[str] = None
    title: Optional[str] = None

class GoogleQueryRequest(BaseModel):
    query: str

class TextUpload(BaseModel):
    title: str
    content: str

class URLIngestRequest(BaseModel):
    url: HttpUrl
