"""FastAPI application entry point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.config import settings
from app.auth.router import router as auth_router
from app.routes.patients import router as patients_router
from app.routes.visits import router as visits_router
from app.routes.clinical import router as clinical_router
from app.routes.medications import router as medications_router
from app.routes.laboratory import router as laboratory_router
from app.routes.radiology import router as radiology_router
from app.routes.billing import router as billing_router
from app.routes.general import (
    queue_router, appt_router, infra_router,
    users_router, rbac_router, profile_router,
    printer_router, settings_router, audit_router, dash_router,
)

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for uploads
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# --- Frontend Integration ---
# Path to the frontend dist folder
FRONTEND_DIST = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "dist")

# Only mount if the dist folder exists (to avoid errors in local dev if not built)
if os.path.exists(FRONTEND_DIST):
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")), name="static")

# Auth
app.include_router(auth_router)

# API v1 routes
PREFIX = "/api/v1"
app.include_router(patients_router, prefix=PREFIX)
app.include_router(visits_router, prefix=PREFIX)
app.include_router(clinical_router, prefix=PREFIX)
app.include_router(medications_router, prefix=PREFIX)
app.include_router(laboratory_router, prefix=PREFIX)
app.include_router(radiology_router, prefix=PREFIX)
app.include_router(billing_router, prefix=PREFIX)
app.include_router(queue_router, prefix=PREFIX)
app.include_router(appt_router, prefix=PREFIX)
app.include_router(infra_router, prefix=PREFIX)
app.include_router(users_router, prefix=PREFIX)
app.include_router(rbac_router, prefix=PREFIX)
app.include_router(profile_router, prefix=PREFIX)
app.include_router(printer_router, prefix=PREFIX)
app.include_router(settings_router, prefix=PREFIX)
app.include_router(audit_router, prefix=PREFIX)
app.include_router(dash_router, prefix=PREFIX)

@app.get("/")
@app.get("/{full_path:path}")
async def serve_frontend(full_path: str = ""):
    # If the request is for an API route but reached here, it's a 404
    if full_path.startswith("api/v1") or full_path.startswith("docs") or full_path.startswith("redoc"):
        return {"detail": "Not Found"}
    
    # Serve index.html for all other routes (Single Page App routing)
    index_path = os.path.join(FRONTEND_DIST, "index.html")
    if os.path.exists(index_path):
        from fastapi.responses import FileResponse
        return FileResponse(index_path)
    
    return {"message": "HMS API", "version": settings.APP_VERSION, "note": "Frontend not built"}
