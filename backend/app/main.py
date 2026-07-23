from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.auth import router as auth_router
from app.api.v1.complaints import router as complaints_router
from app.api.v1.ocr import router as ocr_router
from app.api.v1.agent import router as agent_router

app = FastAPI(
    title="Pharma AI Customer Complaint Management API",
    description="Backend service for AIVOA Copilot powered by FastAPI, Alembic, Supabase PostgreSQL, and LangGraph",
    version="1.0.0",
)

# ─── CORS ────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ─────────────────────────────────────────────────────────────────
app.include_router(auth_router, prefix="/api/v1")
app.include_router(complaints_router, prefix="/api/v1")
app.include_router(ocr_router, prefix="/api/v1")
app.include_router(agent_router, prefix="/api/v1")


# ─── Root Endpoints ──────────────────────────────────────────────────────────
@app.get("/")
async def root():
    return {
        "status": "online",
        "service": "Pharma AI Complaint Management API",
        "version": "1.0.0",
    }


@app.get("/api/v1/health")
async def health_check():
    return {"status": "healthy"}
