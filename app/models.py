
from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey, UniqueConstraint
from .database import Base


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    category = Column(String(50), nullable=False)
    description = Column(Text, nullable=False)
    date = Column(Date, nullable=False)
    venue = Column(String(200), nullable=False)
    image = Column(String(500), nullable=True)


class Registration(Base):
    __tablename__ = "registrations"

    __table_args__ = (
        UniqueConstraint("email", "event_id", name="unique_event_registration"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_name = Column(String(100), nullable=False)
    email = Column(String(150), nullable=False)
    event_id = Column(Integer, ForeignKey("events.id"), nullable=False)
