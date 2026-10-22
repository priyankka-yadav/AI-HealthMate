import re
from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, field_validator


BloodGroup = Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
Gender = Literal["Male", "Female", "Other", "Prefer not to say"]


def normalize_email(value: str) -> str:
    cleaned = value.strip().lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", cleaned):
        raise ValueError("Enter a valid email address.")
    return cleaned


class SignupRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=6)

    @field_validator("name", mode="before")
    @classmethod
    def clean_name(cls, value):
        if isinstance(value, str):
            value = value.strip()
        return value

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, value):
        if isinstance(value, str):
            return normalize_email(value)
        return value

    @field_validator("password")
    @classmethod
    def bcrypt_password_limit(cls, value):
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must be no more than 72 UTF-8 bytes.")
        return value


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=1)

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, value):
        if isinstance(value, str):
            return normalize_email(value)
        return value

    @field_validator("password")
    @classmethod
    def bcrypt_password_limit(cls, value):
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Invalid email or password.")
        return value


class CurrentUserResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: str | None = None
    date_of_birth: str | None = None
    gender: str | None = None
    blood_group: str | None = None
    city: str | None = None

    class Config:
        from_attributes = True


class AuthResponse(BaseModel):
    message: str
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: CurrentUserResponse


class CurrentUserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    email: str | None = Field(default=None, min_length=5, max_length=255)
    phone: str | None = Field(default=None, max_length=20)
    date_of_birth: str | None = Field(default=None, max_length=20)
    gender: Gender | None = None
    blood_group: BloodGroup | None = None
    city: str | None = Field(default=None, max_length=100)

    @field_validator("name", "email", "phone", "date_of_birth", "city", mode="before")
    @classmethod
    def trim_optional_strings(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        return normalize_email(value) if value is not None else value

    @field_validator("date_of_birth")
    @classmethod
    def validate_date(cls, value):
        if value is not None:
            try:
                date.fromisoformat(value)
            except ValueError as exc:
                raise ValueError("Date of birth must use YYYY-MM-DD format.") from exc
        return value
