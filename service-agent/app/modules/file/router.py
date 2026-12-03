from urllib.parse import quote

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Response,
    UploadFile,
)
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas import ApiResponse, deleted, ok, updated
from app.infra.database import get_session
from app.modules.file.schemas import (
    MAX_UPLOAD_BYTES,
    FilePageResponse,
    FileProgressResponse,
    FileRecordResponse,
    FileUpdateRequest,
    FileUploadResponse,
    MultipartInitRequest,
)
from app.modules.file.service import FileService, extract_safe_filename
from app.utils.cos import CosConfigError, CosStorageClient, CosUploadError, get_cos_client

router = APIRouter(prefix="/api/v1/files", tags=["文件管理"])


async def get_file_service(
    session: AsyncSession = Depends(get_session),
) -> FileService:
    return FileService(session)


@router.get("", response_model=ApiResponse[FilePageResponse])
async def list_files(
    keyword: str | None = None,
    file_type: str | None = None,
    module: str | None = None,
    upload_status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: FileService = Depends(get_file_service),
) -> ApiResponse[FilePageResponse]:
    """分页查询文件管理列表。"""
    items, total = await service.list_files(
        keyword=keyword,
        file_type=file_type,
        module=module,
        upload_status=upload_status,
        page=page,
        page_size=page_size,
    )
    return ok(
        FilePageResponse(
            items=[FileRecordResponse.model_validate(item) for item in items],
            total=total,
            page=page,
            page_size=page_size,
        )
    )


@router.get("/progress", response_model=ApiResponse[list[FileProgressResponse]])
async def get_batch_progress(
    ids: str = Query(default="", description="逗号分隔的文件 ID 列表"),
    service: FileService = Depends(get_file_service),
) -> ApiResponse[list[FileProgressResponse]]:
    """批量轮询文件上传进度。"""
    parsed_ids = [int(part) for part in ids.split(",") if part.strip().isdigit()]
    items = await service.get_batch_progress(parsed_ids)
    return ok([FileProgressResponse.model_validate(item) for item in items])


@router.get("/{file_id}", response_model=ApiResponse[FileRecordResponse])
async def get_file_detail(
    file_id: int,
    service: FileService = Depends(get_file_service),
) -> ApiResponse[FileRecordResponse]:
    """查询单个文件详情。"""
    record = await service.get_file(file_id)
    if record is None:
        raise HTTPException(status_code=404, detail="文件不存在")
    return ok(FileRecordResponse.model_validate(record))


@router.get("/{file_id}/progress", response_model=ApiResponse[FileProgressResponse])
async def get_file_progress(
    file_id: int,
    service: FileService = Depends(get_file_service),
) -> ApiResponse[FileProgressResponse]:
    """查询单个文件上传进度与状态。"""
    record = await service.get_file(file_id)
    if record is None:
        raise HTTPException(status_code=404, detail="文件不存在")
    return ok(FileProgressResponse.model_validate(record))


@router.post("/multipart/init", response_model=ApiResponse[FileRecordResponse])
async def init_multipart_upload(
    payload: MultipartInitRequest,
    service: FileService = Depends(get_file_service),
) -> ApiResponse[FileRecordResponse]:
    """初始化断点上传任务（若命中相同文件哈希的未完成任务则直接续传）。"""
    record = await service.init_multipart(payload)
    return ok(FileRecordResponse.model_validate(record), message="初始化上传成功")


@router.post(
    "/multipart/{file_id}/chunk",
    response_model=ApiResponse[FileProgressResponse],
)
async def upload_multipart_chunk(
    file_id: int,
    chunk_index: int = Form(...),
    chunk: UploadFile = File(...),
    service: FileService = Depends(get_file_service),
) -> ApiResponse[FileProgressResponse]:
    """上传单个文件分片并实时更新进度。"""
    data = await chunk.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="文件大小不能超过 20MB")
    record = await service.save_chunk(file_id, chunk_index, data)
    return ok(FileProgressResponse.model_validate(record), message="分片上传成功")


@router.post(
    "/multipart/{file_id}/complete",
    response_model=ApiResponse[FileProgressResponse],
)
async def complete_multipart_upload(
    file_id: int,
    background_tasks: BackgroundTasks,
    service: FileService = Depends(get_file_service),
    cos_client: CosStorageClient = Depends(get_cos_client),
) -> ApiResponse[FileProgressResponse]:
    """触发服务端合并分片并同步上传到腾讯云 COS。"""
    record = await service.start_complete_upload(
        file_id, background_tasks, cos_client
    )
    return ok(FileProgressResponse.model_validate(record), message="正在同步至 COS")


@router.post("/upload", response_model=ApiResponse[FileUploadResponse])
async def upload_file_to_cos(
    file: UploadFile = File(...),
    folder: str = Form(default=""),
    cos_client: CosStorageClient = Depends(get_cos_client),
) -> ApiResponse[FileUploadResponse]:
    """直传单个文件到腾讯云 COS（最大 20MB）。"""
    filename, _ = extract_safe_filename(file.filename)
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if not data:
        raise HTTPException(status_code=400, detail="上传文件不能为空")
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="文件大小不能超过 20MB")

    try:
        result = await cos_client.async_upload_bytes(
            data,
            filename,
            content_type=file.content_type,
            folder=folder.strip(),
        )
    except CosConfigError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except CosUploadError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return ok(
        FileUploadResponse(
            url=result.url,
            key=result.key,
            filename=result.filename,
            size=result.size,
            content_type=result.content_type,
        ),
        message="文件上传成功",
    )


@router.put("/{file_id}", response_model=ApiResponse[FileRecordResponse])
async def update_file(
    file_id: int,
    payload: FileUpdateRequest,
    service: FileService = Depends(get_file_service),
) -> ApiResponse[FileRecordResponse]:
    """修改文件名称、所属模块或备注。"""
    record = await service.update_file(file_id, payload)
    if record is None:
        raise HTTPException(status_code=404, detail="文件不存在")
    return updated(FileRecordResponse.model_validate(record))


@router.patch("/{file_id}", response_model=ApiResponse[FileRecordResponse])
async def patch_file(
    file_id: int,
    payload: FileUpdateRequest,
    service: FileService = Depends(get_file_service),
) -> ApiResponse[FileRecordResponse]:
    """局部修改文件信息。"""
    record = await service.update_file(file_id, payload)
    if record is None:
        raise HTTPException(status_code=404, detail="文件不存在")
    return updated(FileRecordResponse.model_validate(record))


@router.delete("/{file_id}", response_model=ApiResponse[None])
async def delete_file(
    file_id: int,
    service: FileService = Depends(get_file_service),
    cos_client: CosStorageClient = Depends(get_cos_client),
) -> ApiResponse[None]:
    """删除文件记录并同步删除腾讯云 COS 上的对象。"""
    if not await service.delete_file(file_id, cos_client):
        raise HTTPException(status_code=404, detail="文件不存在")
    return deleted()


@router.get("/{file_id}/download")
async def download_file(
    file_id: int,
    service: FileService = Depends(get_file_service),
    cos_client: CosStorageClient = Depends(get_cos_client),
) -> Response:
    """从 COS 读取文件内容并作为附件流返回下载。"""
    data, filename, content_type = await service.download_file(file_id, cos_client)
    encoded_name = quote(filename)
    headers = {
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_name}",
    }
    return Response(
        content=data,
        media_type=content_type or "application/octet-stream",
        headers=headers,
    )
