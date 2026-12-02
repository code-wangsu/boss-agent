from typing import Annotated

from pydantic import BaseModel, EmailStr, Field, SecretStr, StringConstraints


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=80)
    password: SecretStr = Field(min_length=1, max_length=256)


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    displayName: str | None


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse



Username = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
NewPassword = Annotated[SecretStr, Field(min_length=12, max_length=256)]


class RegisterRequest(BaseModel):
    username: Username
    email: EmailStr = Field(max_length=160)
    password: NewPassword
    displayName: str | None = Field(default=None, max_length=100)


class ChangePasswordRequest(BaseModel):
    current_password: SecretStr = Field(min_length=1, max_length=256)
    new_password: NewPassword


class PasswordResetRequest(BaseModel):
    email: EmailStr = Field(max_length=160)


class PasswordResetConfirm(BaseModel):
    token: SecretStr = Field(min_length=1, max_length=2048)
    new_password: NewPassword
