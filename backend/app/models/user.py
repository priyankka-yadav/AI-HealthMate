from datetime import datetime

from sqlalchemy import Column, DateTime, Integer, String, Text
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    email = Column(String(255), unique=True, index=True, nullable=False)

    password_hash = Column(String(255), nullable=False)

    phone = Column(String(20), nullable=True)

    date_of_birth = Column(String(20), nullable=True)

    gender = Column(String(20), nullable=True)

    blood_group = Column(String(5), nullable=True)

    allergies = Column(Text, nullable=True)

    emergency_contact = Column(String(20), nullable=True)

    city = Column(String(100), nullable=True)

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
