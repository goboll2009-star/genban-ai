"""
Genban.ai V2.0 — FastAPI Backend
Entry point for the Sales Copilot API server.
"""
from fastapi import FastAPI
from app.routers import analysis, generation, followup, knowledge, chat
from app.database.config import init_db

app = FastAPI(title="Genban.ai Sales Copilot API", version="2.0.0")

app.include_router(analysis.router, prefix="/api", tags=["analysis"])
app.include_router(generation.router, prefix="/api", tags=["generation"])
app.include_router(followup.router, prefix="/api", tags=["followup"])
app.include_router(knowledge.router, prefix="/api", tags=["knowledge"])
app.include_router(chat.router, prefix="/api", tags=["chat"])

@app.on_event("startup")
async def startup():
    await init_db()

@app.get("/api/health")
async def health():
    return {"status": "ok", "version": "2.0.0"}
