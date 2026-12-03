FROM python:3.14-slim

WORKDIR /app

COPY requirements-runtime.txt .
ARG PIP_INDEX_URL=https://mirrors.aliyun.com/pypi/simple/
RUN --mount=type=cache,target=/root/.cache/pip python -m pip install --retries 5 --timeout 60 \
    --index-url "$PIP_INDEX_URL" -r requirements-runtime.txt

COPY app ./app

CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8001"]
