from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Pharma AI Customer Complaint Management API",
    description="Backend service for AIVOA Copilot powered by FastAPI, Alembic, Supabase PostgreSQL, and LangGraph",
    version="1.0.0",
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {
        "status": "online",
        "service": "Pharma AI Complaint Management API",
        "version": "1.0.0"
    }

@app.get("/api/v1/health")
async def health_check():
    return {"status": "healthy"}
