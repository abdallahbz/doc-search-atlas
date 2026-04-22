from qdrant_client.models import VectorParams, Distance, PointStruct
from qdrant_client import QdrantClient
from sentence_transformers import SentenceTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import json
from models import Document, SearchResult
import uuid
import numpy as np
import re
import unicodedata
from collections import defaultdict

def clean_text(text: str) -> str:
    # Normalize unicode (fix weird encoding)
    text = unicodedata.normalize("NFKC", text)
    # Remove HTML leftovers
    text = re.sub(r"<[^>]+>", " ", text)
    # Remove non-printable chars
    text = re.sub(r"[^\x20-\x7E\n]", " ", text)
    # Normalize whitespace
    text = re.sub(r"\s+", " ", text)
    return text.strip()

def normalize_text(text: str) -> str:
    return text.lower()

def chunk_text(text: str, chunk_size=200, overlap=50):
    words = text.split()
    chunks = []

    for i in range(0, len(words), chunk_size - overlap):
        chunk = words[i:i + chunk_size]
        if chunk:
            chunks.append(" ".join(chunk))

    return chunks

MIN_SCORE = 0.3

class SearchEngine:
    def __init__(self, collection_name: str):
        self.client = QdrantClient(host="localhost", port=6333)
        self.__collection_name = collection_name

        self.__model = SentenceTransformer("all-MiniLM-L6-v2")
        self.__vectorizer = TfidfVectorizer(stop_words="english")
        self.__data = self.__load_documents()
        self.__build_tfidf_index()

        # Ensure collection exists
        if not self.client.collection_exists(self.__collection_name):
            self.client.create_collection(
                collection_name=self.__collection_name,
                vectors_config=VectorParams(size=384, distance=Distance.COSINE),
            )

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
                with_payload=True
            )

            for p in points:
                if p.payload:
                    documents.append(Document(**p.payload))

            if offset is None:
                break

        return documents

    def __build_tfidf_index(self):
        texts = [doc.text for doc in self.__data]

        if texts:
            self.__tfidf_matrix = self.__vectorizer.fit_transform(texts)
        else:
            self.__tfidf_matrix = None

    def clear_collection(self):
        if self.client.collection_exists(self.__collection_name):
            self.client.delete_collection(self.__collection_name)
        self.client.create_collection(
                collection_name=self.__collection_name,
                vectors_config=VectorParams(size=384, distance=Distance.COSINE),
        )
        self.__data = []

    def insert_data(self, payload: Document):
        parent_id = payload.id

        cleaned = normalize_text(clean_text(payload.text))
        chunks = chunk_text(cleaned)

        for i, chunk in enumerate(chunks):
            if len(chunk.split()) < 20:
                continue

            chunk_id = str(uuid.uuid4())
            embedding = self.__model.encode(chunk).tolist()

            doc = Document(
                id=chunk_id,
                title=payload.title,
                text=chunk,
                url=payload.url,
                parent_id=parent_id
            )

            self.__data.append(doc)

            self.client.upsert(
                collection_name=self.__collection_name,
                wait=True,
                points=[
                    PointStruct(
                        id=chunk_id,
                        vector=embedding,
                        payload=doc.__dict__
                    )
                ]
            )

        self.__build_tfidf_index()

    # Semantic search (Qdrant)
    def __semantic_search(self, query_vector: list[float], limit: int = 10):
        results = self.client.query_points(
            collection_name=self.__collection_name,
            query=query_vector,
            with_payload=True,
            limit=limit
        ).points

        return [
            {
                "score": r.score,
                "document": Document(**r.payload) #type:ignore
            }
            for r in results
        ]

    # Hybrid search
    def search(self, query: str, alpha: float = 0.7, semantic_limit: int = 10) -> list[SearchResult]:
        #Semantic search (Qdrant)
        query_vector = self.__model.encode(query).tolist()
        semantic_results = self.__semantic_search(query_vector, semantic_limit)

        if not semantic_results:
            return []
        #Extract chunk documents
        documents: list[Document] = [r["document"] for r in semantic_results]

        #TF-IDF scoring (on chunks)
        tfidf_matrix = self.__vectorizer.transform([doc.text for doc in documents])
        query_matrix = self.__vectorizer.transform([query])

        syntax_scores = cosine_similarity(query_matrix, tfidf_matrix)[0]
        semantic_scores = np.array([r["score"] for r in semantic_results], dtype=np.float64)

        #Hybrid score
        total_scores = alpha * semantic_scores + (1 - alpha) * syntax_scores
        
        #Group chunks by parent document
        grouped = defaultdict(list)
        for i, doc in enumerate(documents):
            score = float(total_scores[i])
            if score <= MIN_SCORE:
                continue
            grouped[doc.parent_id].append((doc, score))

        #Build final results (1 per document)
        final_results: list[SearchResult] = []
        analyzer = self.__vectorizer.build_analyzer()
        query_terms = set(analyzer(query))
        for parent_id, group in grouped.items():
            # pick best chunk
            best_doc, best_score = max(group, key=lambda x: x[1])
            # build snippet (best chunk)
            snippet = best_doc.text
            #term scores
            row = self.__vectorizer.transform([best_doc.text]).getcol(0)
            features = self.__vectorizer.get_feature_names_out()
            term_scores = {
                word: score
                for word, score in zip(features, row)
                if word in query_terms and score > 0
            }

            final_results.append(SearchResult(
                doc_id=parent_id,
                title=best_doc.title,
                header=snippet,
                url=best_doc.url,
                score=best_score,
                term_scores=term_scores
            ))


        final_results.sort(key=lambda x: x.score, reverse=True)
        return final_results


if __name__ == "__main__":
    with open("./scraped_data.json", encoding="utf-8") as file:
        data = json.load(file)
    search_engine = SearchEngine("doc_search")
    result = search_engine.search("what is a random forest")
    titles = [{"title": doc.title, "score": doc.score} for doc in result]
        