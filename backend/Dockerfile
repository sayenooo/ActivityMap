# FastAPI API for ActivityMap. Supabase is managed separately.
# Build with: docker build -t activitymap-api ./backend
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000
WORKDIR /app

COPY requirements.txt ./
RUN python -m pip install --no-cache-dir -r requirements.txt \
    && useradd --create-home --uid 10001 activitymap

COPY app/ ./app/
USER activitymap
EXPOSE 8000

# /health only checks process liveness; /ready checks database connectivity.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:' + os.environ.get('PORT', '8000') + '/health', timeout=3).read()" || exit 1

# Hosts like Render/Railway assign PORT; do not commit any .env secrets.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
