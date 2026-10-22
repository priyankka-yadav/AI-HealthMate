from sqlalchemy import (
    Boolean, Column, DateTime, Integer, String, Text, func
)
from app.database import Base


class BloodDonor(Base):
    __tablename__ = "blood_donors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    blood_group = Column(String(3), nullable=False, index=True)
    city = Column(String(100), nullable=False, index=True)
    area = Column(String(150), nullable=True)
    phone = Column(String(100), nullable=False)
    available = Column(Boolean, default=True, nullable=False)
    consent_to_contact = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class BloodBank(Base):
    __tablename__ = "blood_banks"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    city = Column(String(100), nullable=False, index=True)
    address = Column(String(255), nullable=False)
    phone = Column(String(100), nullable=True)
    verified = Column(Boolean, default=False, nullable=False)


class BloodRequest(Base):
    __tablename__ = "blood_requests"

    id = Column(Integer, primary_key=True, index=True)
    requester_name = Column(String(100), nullable=False)
    contact_phone = Column(String(100), nullable=False)
    blood_group = Column(String(3), nullable=False, index=True)
    city = Column(String(100), nullable=False, index=True)
    hospital_name = Column(String(150), nullable=False)
    units_needed = Column(Integer, nullable=False, default=1)
    urgency = Column(String(20), nullable=False, default="normal")
    details = Column(Text, nullable=True)
    status = Column(String(20), nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())