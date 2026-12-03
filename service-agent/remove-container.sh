#!/usr/bin/env bash
set -euo pipefail

container_name=service-agent

docker info >/dev/null
existing_container="$(docker container ls -aq --filter "name=^/${container_name}$")"
if [[ -z "$existing_container" ]]; then
    printf '容器 %s 不存在，无需删除。\n' "$container_name"
    exit 0
fi

if [[ "$(docker container inspect --format '{{.State.Running}}' "$existing_container")" == true ]]; then
    printf '正在停止容器 %s…\n' "$container_name"
    docker container stop "$existing_container" >/dev/null
fi

docker container rm "$existing_container" >/dev/null
printf '已删除容器 %s。\n' "$container_name"
