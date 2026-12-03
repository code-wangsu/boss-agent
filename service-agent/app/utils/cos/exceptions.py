class CosError(RuntimeError):
    """腾讯云 COS 工具包基础异常。"""


class CosConfigError(CosError):
    """COS 密钥或存储桶配置缺失/不合法异常。"""


class CosUploadError(CosError):
    """COS 文件上传或对象操作异常。"""
