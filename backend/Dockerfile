# --- Production image for the FastAPI backend ---
FROM python:3.11-slim

# Fail fast on errors and keep Python output unbuffered for container logs.
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# System dependencies kept minimal; install build tools only when needed by wheels.
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies first to leverage Docker layer caching.
COPY requirements.txt ./
RUN pip install --upgrade pip && pip install -r requirements.txt

# Copy the application source (migrations, app package, alembic config).
COPY . .

# Persistent data directories: mounted as named volumes in docker-compose.
RUN mkdir -p /app/data /app/storage/uploads

EXPOSE 8000

# Apply migrations, then start the ASGI server.
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
