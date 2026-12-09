
from datetime import date
from pathlib import Path

from fastapi import FastAPI, Depends, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from .database import engine, get_db
from .models import Base, Event, Registration


# Create database tables automatically
Base.metadata.create_all(bind=engine)

app = FastAPI(title="EventEase API")

STATIC_DIR = Path(__file__).parent / "static"

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


class EventCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    category: str
    description: str
    date: date
    venue: str
    image: str = ""


class RegistrationCreate(BaseModel):
    user_name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=150)
    event_id: int


@app.get("/")
def home():
    from fastapi.responses import FileResponse
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/events")
def get_events(db: Session = Depends(get_db)):
    events = db.query(Event).order_by(Event.date.asc()).all()

    return [
        {
            "id": event.id,
            "name": event.name,
            "category": event.category,
            "description": event.description,
            "date": event.date.isoformat(),
            "venue": event.venue,
            "image": event.image
        }
        for event in events
    ]


@app.post("/api/events", status_code=201)
def create_event(data: EventCreate, db: Session = Depends(get_db)):
    event = Event(**data.model_dump())

    db.add(event)
    db.commit()
    db.refresh(event)

    return {"message": "Event created successfully", "id": event.id}


@app.delete("/api/events/{event_id}")
def delete_event(event_id: int, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()

    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    db.query(Registration).filter(
        Registration.event_id == event_id
    ).delete(synchronize_session=False)

    db.delete(event)
    db.commit()

    return {"message": "Event deleted successfully"}


@app.post("/api/register", status_code=201)
def register_for_event(
    data: RegistrationCreate,
    db: Session = Depends(get_db)
):
    event = db.query(Event).filter(Event.id == data.event_id).first()

    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    registration = Registration(
        user_name=data.user_name,
        email=data.email.lower().strip(),
        event_id=data.event_id
    )

    db.add(registration)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="You are already registered for this event"
        )

    return {"message": "Registration successful!"}


@app.get("/api/registrations")
def get_registrations(db: Session = Depends(get_db)):
    results = (
        db.query(Registration, Event.name)
        .join(Event, Registration.event_id == Event.id)
        .order_by(Registration.id.desc())
        .all()
    )

    return [
        {
            "id": registration.id,
            "user_name": registration.user_name,
            "email": registration.email,
            "event_name": event_name,
            "event_id": registration.event_id
        }
        for registration, event_name in results
    ]
