"""
Smart Lost & Found - CLIP Image Similarity Service
Computes real cosine similarity between two item images using openai/clip-vit-base-patch32.
"""

from contextlib import asynccontextmanager
from functools import lru_cache
from io import BytesIO
import logging
import os
from typing import Optional

from fastapi import FastAPI, HTTPException
from PIL import Image
from pydantic import BaseModel
import requests
import torch
from transformers import CLIPModel, CLIPProcessor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("clip-service")

MODEL_NAME = os.getenv("CLIP_MODEL_NAME", "openai/clip-vit-base-patch32")
ITEM_SERVICE_URI = os.getenv("ITEM_SERVICE_URI", "http://item-service:8000").rstrip("/")

_model: Optional[CLIPModel] = None
_processor: Optional[CLIPProcessor] = None


class SimilarityRequest(BaseModel):
    image1Url: str
    image2Url: str


class SimilarityResponse(BaseModel):
    similarity: float
    cosineSimilarity: float
    model: str


def _resolve_url(raw_url: str) -> str:
    url = (raw_url or "").strip()
    if not url:
        raise ValueError("Empty image URL")
    if url.startswith(("http://", "https://")):
        return url
    if url.startswith("/"):
        return f"{ITEM_SERVICE_URI}{url}"
    return f"{ITEM_SERVICE_URI}/{url}"


@lru_cache(maxsize=256)
def _compute_embedding(resolved_url: str) -> torch.Tensor:
    if _model is None or _processor is None:
        raise RuntimeError("CLIP model is not loaded")

    resp = requests.get(resolved_url, timeout=8)
    resp.raise_for_status()

    image = Image.open(BytesIO(resp.content)).convert("RGB")
    inputs = _processor(images=image, return_tensors="pt")
    with torch.no_grad():
        features = _model.get_image_features(**inputs)
        if not isinstance(features, torch.Tensor):
            features = getattr(features, "image_embeds", getattr(features, "pooler_output", features))
        features = features / features.norm(p=2, dim=-1, keepdim=True)
    return features.squeeze(0).cpu()


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _model, _processor
    logger.info("Loading CLIP model '%s'...", MODEL_NAME)
    _processor = CLIPProcessor.from_pretrained(MODEL_NAME)
    _model = CLIPModel.from_pretrained(MODEL_NAME)
    _model.eval()
    logger.info("CLIP model '%s' loaded successfully.", MODEL_NAME)
    yield


app = FastAPI(
    title="Smart Lost & Found - CLIP Similarity Service",
    version="1.0.0",
    lifespan=lifespan,
)


@app.get("/health")
def health():
    if _model is None or _processor is None:
        raise HTTPException(status_code=503, detail="CLIP model not loaded")
    return {"status": "healthy", "model": MODEL_NAME, "loaded": True}


@app.post("/similarity", response_model=SimilarityResponse)
def compute_similarity(payload: SimilarityRequest):
    if not payload.image1Url or not payload.image2Url:
        raise HTTPException(status_code=400, detail="Both image1Url and image2Url are required")

    try:
        url1 = _resolve_url(payload.image1Url)
        url2 = _resolve_url(payload.image2Url)
        emb1 = _compute_embedding(url1)
        emb2 = _compute_embedding(url2)
        cos_sim = float(torch.dot(emb1, emb2).item())
        similarity = max(0.0, min(1.0, cos_sim))
        return SimilarityResponse(
            similarity=round(similarity, 4),
            cosineSimilarity=round(cos_sim, 4),
            model=MODEL_NAME,
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("CLIP similarity failed for (%s, %s): %s", payload.image1Url, payload.image2Url, exc)
        raise HTTPException(status_code=422, detail=f"Could not compute image similarity: {exc}")
