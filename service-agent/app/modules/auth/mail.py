import logging
import smtplib
import ssl
from email.message import EmailMessage


def send_reset_token(
    host: str, port: int, username: str, password: str, sender: str, recipient: str, token: str
) -> None:
    message = EmailMessage()
    message["From"] = sender
    message["To"] = recipient
    message["Subject"] = "重置登录密码"
    message.set_content(f"请在 15 分钟内使用以下一次性凭证重置密码：\n\n{token}")
    try:
        with smtplib.SMTP_SSL(host, port, timeout=10, context=ssl.create_default_context()) as smtp:
            if username:
                smtp.login(username, password)
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException):
        logging.getLogger(__name__).error("发送密码重置邮件失败")
