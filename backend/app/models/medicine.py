from sqlalchemy import Column, Integer, String, Date, Boolean, ForeignKey, Time
from sqlalchemy.orm import relationship

from app.database import Base


class Medication(Base):
    __tablename__ = "medications"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    medicine_name = Column(String, nullable=False)
    dosage = Column(String, nullable=True)
    frequency = Column(String, nullable=True)
    instructions = Column(String, nullable=True)

    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)

    active = Column(Boolean, default=True, nullable=False)

    user = relationship("User", backref="medications")

    reminders = relationship(
        "MedicationReminder",
        back_populates="medication",
        cascade="all, delete-orphan"
    )


class MedicationReminder(Base):
    __tablename__ = "medication_reminders"

    id = Column(Integer, primary_key=True, index=True)

    medication_id = Column(
        Integer,
        ForeignKey("medications.id"),
        nullable=False,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    reminder_time = Column(Time, nullable=False)

    # Example: "Mon,Tue,Wed,Thu,Fri"
    days_of_week = Column(String, nullable=True)

    enabled = Column(Boolean, default=True, nullable=False)

    medication = relationship(
        "Medication",
        back_populates="reminders"
    )

    user = relationship("User", backref="medication_reminders")