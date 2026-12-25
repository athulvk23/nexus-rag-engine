import io

import pytest
from fastapi.testclient import TestClient

from backend.agents.debate_synthesis_agent import DebateSynthesisAgent
from backend.main import app

client = TestClient(app)


def upload(name, text, title=None):
    return client.post(
        "/api/upload",
        files={"file": (name, io.BytesIO(text.encode()), "text/plain")},
        data={"title": title or name},
    )


def documents():
    return {d["doc_title"]: d for d in client.get("/api/documents").json()["documents"]}


def test_status_reports_the_bootstrapped_corpus():
    body = client.get("/api/status").json()
    assert body["status"] == "online"
    assert body["vector_stats"]["total_chunks"] > 0


@pytest.mark.parametrize("sample", client.get("/api/sample-queries").json(), ids=lambda s: s["id"])
def test_sample_queries_return_cited_answers(sample):
    body = client.post("/api/query", json={"query": sample["query"]}).json()
    assert "[Source 1]" in body["response"]
    assert body["citations"]
    assert 0 <= body["rag_triad"]["faithfulness"] <= 100


def test_stream_ends_with_the_final_result():
    text = client.post("/api/query/stream", json={"query": "What is BM25?"}).text
    assert text.strip().split("\n\n")[-1].startswith("event: final_result")


def test_uploaded_document_is_found_replaced_and_deleted():
    fact = "The Zephyrine turbine at Kollam station spins at 4200 revolutions during monsoon season."
    assert upload("zephyrine.txt", fact, "Zephyrine").status_code == 200
    answer = client.post("/api/query", json={"query": "How fast does the Zephyrine turbine at Kollam spin?"}).json()
    assert "4200" in answer["response"]
    # An unrelated question must not be padded with canned RAG advice.
    assert "Comparative Evaluation Matrix" not in answer["response"]

    assert upload("zephyrine.txt", fact.replace("4200", "5100"), "Zephyrine").status_code == 200
    doc = documents()["Zephyrine"]
    assert "5100" in doc["chunks"][0]["snippet"] and doc["chunk_count"] == 1

    assert client.delete(f"/api/documents/{doc['doc_id']}").status_code == 200
    assert "Zephyrine" not in documents()
    assert client.delete(f"/api/documents/{doc['doc_id']}").status_code == 404


def test_bad_uploads_are_rejected_not_indexed():
    before = len(documents())
    assert upload("empty.txt", "   ").status_code == 400
    broken = client.post("/api/upload", files={"file": ("x.pdf", io.BytesIO(b"not a pdf"), "application/pdf")})
    assert broken.status_code == 400
    assert len(documents()) == before


def test_api_key_is_never_returned():
    client.post("/api/config", json={"api_key": "test-value"})
    try:
        assert client.get("/api/config").json()["api_key"] == "***"
        assert "test-value" not in client.get("/api/status").text
    finally:
        client.post("/api/config", json={"api_key": ""})


def test_missing_key_falls_back_and_says_so():
    body = client.post("/api/query", json={"query": "What is BM25?", "provider": "gemini"}).json()
    assert "gemini unavailable" in body["telemetry"]["engine_mode"]


def test_static_route_cannot_leave_the_build_folder():
    assert "FastAPI(" not in client.get("/..%2f..%2fbackend%2fmain.py").text


def test_evidence_score():
    assert DebateSynthesisAgent._evidence_score([]) == 0.0
    assert DebateSynthesisAgent._evidence_score([{"relevance_score": 0.4}, {"relevance_score": 0.6}]) == 0.5
