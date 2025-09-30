from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import json
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, date

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# JSON file storage
EVENTS_FILE = ROOT_DIR / 'calendar_events.json'

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class CalendarEvent(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = ""
    date: str  # YYYY-MM-DD format
    time: Optional[str] = ""  # HH:MM format
    category: str = "personal"
    color: str = "#3b82f6"  # Default blue color
    created_at: str = Field(default_factory=lambda: datetime.now().isoformat())

class CalendarEventCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    date: str
    time: Optional[str] = ""
    category: str = "personal"
    color: str = "#3b82f6"

class CalendarEventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    date: Optional[str] = None
    time: Optional[str] = None
    category: Optional[str] = None
    color: Optional[str] = None

# Helper functions for JSON file operations
def load_events():
    try:
        if EVENTS_FILE.exists():
            with open(EVENTS_FILE, 'r') as f:
                return json.load(f)
        return []
    except Exception as e:
        logger.error(f"Error loading events: {e}")
        return []

def save_events(events):
    try:
        with open(EVENTS_FILE, 'w') as f:
            json.dump(events, f, indent=2)
        return True
    except Exception as e:
        logger.error(f"Error saving events: {e}")
        return False

# Calendar API endpoints
@api_router.get("/")
async def root():
    return {"message": "Personal Calendar API"}

@api_router.get("/events", response_model=List[CalendarEvent])
async def get_events():
    """Get all calendar events"""
    events = load_events()
    return [CalendarEvent(**event) for event in events]

@api_router.get("/events/{event_id}", response_model=CalendarEvent)
async def get_event(event_id: str):
    """Get a specific calendar event"""
    events = load_events()
    event = next((e for e in events if e['id'] == event_id), None)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return CalendarEvent(**event)

@api_router.post("/events", response_model=CalendarEvent)
async def create_event(event: CalendarEventCreate):
    """Create a new calendar event"""
    events = load_events()
    
    new_event = CalendarEvent(**event.dict())
    events.append(new_event.dict())
    
    if save_events(events):
        return new_event
    else:
        raise HTTPException(status_code=500, detail="Failed to save event")

@api_router.put("/events/{event_id}", response_model=CalendarEvent)
async def update_event(event_id: str, event_update: CalendarEventUpdate):
    """Update a calendar event"""
    events = load_events()
    event_index = next((i for i, e in enumerate(events) if e['id'] == event_id), None)
    
    if event_index is None:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Update only provided fields
    for field, value in event_update.dict(exclude_unset=True).items():
        events[event_index][field] = value
    
    if save_events(events):
        return CalendarEvent(**events[event_index])
    else:
        raise HTTPException(status_code=500, detail="Failed to update event")

@api_router.delete("/events/{event_id}")
async def delete_event(event_id: str):
    """Delete a calendar event"""
    events = load_events()
    event_index = next((i for i, e in enumerate(events) if e['id'] == event_id), None)
    
    if event_index is None:
        raise HTTPException(status_code=404, detail="Event not found")
    
    events.pop(event_index)
    
    if save_events(events):
        return {"message": "Event deleted successfully"}
    else:
        raise HTTPException(status_code=500, detail="Failed to delete event")

@api_router.get("/events/date/{date_str}")
async def get_events_by_date(date_str: str):
    """Get events for a specific date (YYYY-MM-DD)"""
    events = load_events()
    date_events = [event for event in events if event['date'] == date_str]
    return [CalendarEvent(**event) for event in date_events]

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize empty events file if it doesn't exist
if not EVENTS_FILE.exists():
    save_events([])
    logger.info("Initialized empty calendar events file")
