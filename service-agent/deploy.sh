#!/usr/bin/env bash
set -euo pipefail

# 从任意目录执行时，都以脚本所在目录为构建目录。
cd -- "$(dirname -- "$0")"
container_name=service-agent
image_name=service-agent:1
health_url=http://127.0.0.1:8001/health

for command in docker curl; do
    if ! command -v "$command" >/dev/null 2>&1; then
        printf '缺少命令：%s\n' "$command" >&2
        exit 1
    fi
done

for file in Dockerfile .dockerignore requirement.txt app/main.py .env; do
    if [[ ! -f "$file" ]]; then
        printf '缺少文件：%s/%s\n' "$PWD" "$file" >&2
        exit 1
    fi
done

docker info >/dev/null
if docker container inspect "$container_name" >/dev/null 2>&1; then
    printf '容器 %s 已存在，请先确认是否需要保留。\n' "$container_name" >&2
    exit 1
fi

chmod 600 .env
docker build -t "$image_name" .
docker run -d \
    --name "$container_name" \
    --restart unless-stopped \
    --network host \
    --mount "type=bind,source=$PWD/.env,target=/app/.env,readonly" \
    "$image_name" \
    python -m uvicorn app.main:app --host 127.0.0.1 --port 8001

# 给应用和依赖初始化留出时间，失败时输出容器日志。
for ((attempt = 1; attempt <= 30; attempt++)); do
    if [[ $(docker inspect --format '{{.State.Running}}' "$container_name") == true ]] \
        && curl -fsS --max-time 2 "$health_url" 2>/dev/null; then
        printf '\n后端健康检查通过，请查看 MySQL 和 Redis 的启动日志。\n'
        docker logs --tail 40 "$container_name"
        exit 0
    fi
    sleep 1
done

printf '\n后端健康检查失败，容器日志如下。\n' >&2
docker logs --tail 100 "$container_name" >&2
exit 1
