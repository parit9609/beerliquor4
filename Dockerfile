# One image: the FastAPI backend also serves the frontend, so site and API share one origin.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 DB_PATH=/data/store.db
WORKDIR /app/backend

COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ .
COPY frontend/ ../frontend/

RUN useradd --system app && mkdir /data && chown app /data
USER app
VOLUME /data
EXPOSE 8001

# Hosts such as Render, Railway and Cloud Run set PORT; 8001 otherwise. exec so uvicorn gets stop signals.
CMD ["sh", "-c", "exec uvicorn app:app --host 0.0.0.0 --port ${PORT:-8001}"]
