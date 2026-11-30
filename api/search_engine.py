import json
import os
import re
import unicodedata
import uuid
from collections import defaultdict

import numpy as np
from models import Document, SearchResult
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, PointStruct, VectorParams
from sentence_transformers import SentenceTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def clean_text(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = re.sub(r"<[^>]+>", " ", text)
    text = "".join(
        char if char in "\n\t" or unicodedata.category(char) != "Cc" else " "
        for char in text
    )
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def normalize_text(text: str) -> str:
    return text.lower()


def chunk_text(text: str, chunk_size=200, overlap=50):
    words = text.split()
    chunks = []

    for i in range(0, len(words), chunk_size - overlap):
        chunk = words[i : i + chunk_size]
        if chunk:
            chunks.append(" ".join(chunk))

    return chunks


class SearchEngine:
    def __init__(self, collection_name: str):
        self.client = QdrantClient(url=os.getenv("QDRANT_URL", "http://localhost:6333"))
        self.__collection_name = collection_name

        self.__model = SentenceTransformer("all-MiniLM-L6-v2")
        self.__vectorizer = TfidfVectorizer(stop_words="english")
        self.__tfidf_matrix = None

        # Ensure collection exists
        if not self.client.collection_exists(self.__collection_name):
            self.client.create_collection(
                collection_name=self.__collection_name,
                vectors_config=VectorParams(size=384, distance=Distance.COSINE),
            )

        self.__data = self.__load_documents()
        self.__build_tfidf_index()

    @property
    def collection_name(self):
        return self.__collection_name

    @property
    def data(self):
        return self.__data

    # Load from Qdrant
    def __load_documents(self) -> list[Document]:
        documents = []
        offset = None

        while True:
            points, offset = self.client.scroll(
                collection_name=self.__collection_name,
                limit=100,
                offset=offset,
                with_payload=True,
            )

            for p in points:
                if p.payload:
                    documents.append(Document(**p.payload))

            if offset is None:
                break

        return documents

    def __build_tfidf_index(self):
        texts = [doc.text for doc in self.__data]
        self.__vectorizer = TfidfVectorizer(stop_words="english")
        self.__tfidf_matrix = None
        if not texts:
            return

        try:
            self.__tfidf_matrix = self.__vectorizer.fit_transform(texts)
        except ValueError:
            # Keep indexing usable for corpora made entirely of stop words.
            self.__vectorizer = TfidfVectorizer()
            try:
                self.__tfidf_matrix = self.__vectorizer.fit_transform(texts)
            except ValueError:
                # Punctuation-only chunks have no terms for TF-IDF.
                self.__tfidf_matrix = None

    def clear_collection(self):
        if self.client.collection_exists(self.__collection_name):
            self.client.delete_collection(self.__collection_name)
        self.client.create_collection(
            collection_name=self.__collection_name,
            vectors_config=VectorParams(size=384, distance=Distance.COSINE),
        )
        self.__data = []
        self.__build_tfidf_index()

    def insert_data(self, payload: Document) -> int:
        cleaned = normalize_text(clean_text(payload.text))
        if not cleaned:
            raise ValueError("The document contains no extractable text to index")

        parent_id = payload.parent_id or payload.id
        chunks = chunk_text(cleaned)
        docs = []
        points = []
        for chunk_index, chunk in enumerate(chunks):
            chunk_id = str(uuid.uuid4())
            embedding = self.__model.encode(chunk).tolist()
            doc = Document(
                id=chunk_id,
                title=payload.title,
                text=chunk,
                url=payload.url,
                parent_id=parent_id,
                chunk_index=chunk_index,
            )
            docs.append(doc)
            points.append(
                PointStruct(id=chunk_id, vector=embedding, payload=doc.__dict__)
            )

        if not points:
            raise ValueError("The document did not produce any indexable chunks")

        self.client.upsert(
            collection_name=self.__collection_name,
            wait=True,
            points=points,
        )
        self.__data.extend(docs)
        self.__build_tfidf_index()
        return len(docs)

    # Semantic search (Qdrant)
    def __semantic_search(self, query_vector: list[float], limit: int = 10):
        results = self.client.query_points(
            collection_name=self.__collection_name,
            query=query_vector,
            with_payload=True,
            limit=limit,
        ).points

        return [
            {
                "score": r.score,
                "document": Document(**r.payload),  # type:ignore
            }
            for r in results
        ]

    # Hybrid search
    def search(
        self, query: str, alpha: float = 0.7, semantic_limit: int = 10
    ) -> list[SearchResult]:
        query = query.strip()
        if not query or not self.__data:
            return []

        # Retrieve a broader semantic candidate set, then include lexical
        # candidates from the full corpus so keyword-only ranking can find them.
        query_vector = self.__model.encode(query).tolist()
        candidate_limit = min(max(semantic_limit * 5, 50), len(self.__data))
        semantic_results = self.__semantic_search(query_vector, candidate_limit)
        semantic_by_id = {
            result["document"].id: float(result["score"]) for result in semantic_results
        }

        if self.__tfidf_matrix is not None:
            query_matrix = self.__vectorizer.transform([query])
            syntax_scores = cosine_similarity(query_matrix, self.__tfidf_matrix).ravel()
        else:
            syntax_scores = np.zeros(len(self.__data), dtype=np.float64)

        lexical_limit = min(max(semantic_limit * 5, 50), len(self.__data))
        lexical_candidates = set(np.argsort(syntax_scores)[-lexical_limit:].tolist())
        semantic_candidates = {
            index for index, doc in enumerate(self.__data) if doc.id in semantic_by_id
        }
        candidate_indices = semantic_candidates | lexical_candidates

        # Group chunks by parent document
        grouped = defaultdict(list)
        for index in candidate_indices:
            doc = self.__data[index]
            semantic_score = semantic_by_id.get(doc.id, 0.0)
            lexical_score = float(syntax_scores[index])
            if alpha >= 1 and doc.id not in semantic_by_id:
                continue
            if alpha <= 0 and lexical_score <= 0:
                continue
            score = alpha * semantic_score + (1 - alpha) * lexical_score
            if score <= 0:
                continue
            grouped[doc.parent_id or doc.id].append((doc, score))

        # Build final results (1 per document)
        final_results: list[SearchResult] = []
        analyzer = self.__vectorizer.build_analyzer()
        query_terms = set(analyzer(query))
        for parent_id, group in grouped.items():
            # pick best chunk
            best_doc, best_score = max(group, key=lambda x: x[1])
            # build snippet (best chunk)
            snippet = best_doc.text
            # term scores
            row = self.__vectorizer.transform([best_doc.text])
            term_scores = {
                word: float(row[0, self.__vectorizer.vocabulary_[word]])
                for word in query_terms
                if self.__tfidf_matrix is not None
                and word in self.__vectorizer.vocabulary_
                and row[0, self.__vectorizer.vocabulary_[word]] > 0
            }

            final_results.append(
                SearchResult(
                    doc_id=parent_id,
                    title=best_doc.title,
                    header=snippet,
                    url=best_doc.url,
                    score=best_score,
                    term_scores=term_scores,
                )
            )

        final_results.sort(key=lambda x: x.score, reverse=True)
        return final_results[:semantic_limit]


if __name__ == "__main__":
    with open("./scraped_data.json", encoding="utf-8") as file:
        data = json.load(file)
    search_engine = SearchEngine("doc_search")
    result = search_engine.search("what is a random forest")
    titles = [{"title": doc.title, "score": doc.score} for doc in result]
