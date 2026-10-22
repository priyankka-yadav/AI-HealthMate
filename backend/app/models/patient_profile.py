from sqlalchemy import Column, Integer, String, Float, ForeignKey, Text
from sqlalchemy.orm import relationship

from app.database import Base


class PatientProfile(Base):
    __tablename__ = "patient_profiles"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        unique=True,
        nullable=False
    )

    name = Column(String, nullable=False)
    age = Column(Integer, nullable=True)
    gender = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    blood_group = Column(String, nullable=True)
    height = Column(Float, nullable=True)
    weight = Column(Float, nullable=True)
    address = Column(Text, nullable=True)
    emergency_name = Column(String(200), nullable=True)
    emergency_relation = Column(String(100), nullable=True)
    medical_history = Column(Text, nullable=True)
    medications = Column(Text, nullable=True)
    lifestyle = Column(Text, nullable=True)
    additional_notes = Column(Text, nullable=True)

    user = relationship("User", backref="patient_profile")
