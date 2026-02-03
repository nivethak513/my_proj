from fastapi import FastAPI
from routers.patients import router as patients_router

app = FastAPI(title="HOCS API")


@app.get("/")
def root():
    return {"service": "HOCS", "status": "running"}


app.include_router(patients_router)
