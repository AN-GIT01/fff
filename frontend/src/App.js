import React, { useState, useEffect } from 'react';
import './App.css';
import { Calendar } from './components/ui/calendar';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './components/ui/dialog';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Textarea } from './components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Badge } from './components/ui/badge';
import { toast } from 'sonner';
import { Toaster } from './components/ui/sonner';
import axios from 'axios';
import { format } from 'date-fns';
import { Plus, Edit2, Trash2, Calendar as CalendarIcon, Clock } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Event categories with colors
const EVENT_CATEGORIES = {
  personal: { name: 'Personal', color: '#10b981' },
  work: { name: 'Work', color: '#3b82f6' },
  health: { name: 'Health', color: '#ef4444' },
  social: { name: 'Social', color: '#f59e0b' },
  education: { name: 'Education', color: '#8b5cf6' },
  other: { name: 'Other', color: '#6b7280' }
};

function App() {
  const [selectedDate, setSelectedDate] = useState(() => {
    // Ensure we always have a valid date
    const now = new Date();
    return isNaN(now.getTime()) ? new Date(2025, 8, 30) : now; // Default to Sept 30, 2025 if invalid
  });
  const [events, setEvents] = useState([]);
  const [selectedDateEvents, setSelectedDateEvents] = useState([]);
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentEvent, setCurrentEvent] = useState(null);
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    category: 'personal',
    color: '#10b981'
  });

  // Load all events
  const loadEvents = async () => {
    try {
      console.log('Loading events from:', `${API}/events`);
      const response = await axios.get(`${API}/events`);
      console.log('Events loaded:', response.data);
      setEvents(response.data);
    } catch (error) {
      console.error('Error loading events:', error);
      toast.error('Failed to load events');
    }
  };

  // Load events for selected date
  const loadEventsForDate = async (date) => {
    // Validate date before formatting
    if (!date || isNaN(date.getTime())) {
      console.error('Invalid date provided to loadEventsForDate:', date);
      setSelectedDateEvents([]);
      return;
    }
    
    const dateStr = format(date, 'yyyy-MM-dd');
    try {
      console.log('Loading events for date:', dateStr);
      console.log('API URL:', `${API}/events/date/${dateStr}`);
      const response = await axios.get(`${API}/events/date/${dateStr}`);
      console.log('Date events loaded:', response.data);
      setSelectedDateEvents(response.data);
    } catch (error) {
      console.error('Error loading events for date:', error);
      setSelectedDateEvents([]);
    }
  };

  // Create new event
  const createEvent = async () => {
    try {
      await axios.post(`${API}/events`, eventForm);
      toast.success('Event created successfully!');
      resetForm();
      setIsEventDialogOpen(false);
      loadEvents();
      loadEventsForDate(selectedDate);
    } catch (error) {
      console.error('Error creating event:', error);
      toast.error('Failed to create event');
    }
  };

  // Update event
  const updateEvent = async () => {
    try {
      await axios.put(`${API}/events/${currentEvent.id}`, eventForm);
      toast.success('Event updated successfully!');
      resetForm();
      setIsEventDialogOpen(false);
      setIsEditMode(false);
      setCurrentEvent(null);
      loadEvents();
      loadEventsForDate(selectedDate);
    } catch (error) {
      console.error('Error updating event:', error);
      toast.error('Failed to update event');
    }
  };

  // Delete event
  const deleteEvent = async (eventId) => {
    try {
      await axios.delete(`${API}/events/${eventId}`);
      toast.success('Event deleted successfully!');
      loadEvents();
      loadEventsForDate(selectedDate);
    } catch (error) {
      console.error('Error deleting event:', error);
      toast.error('Failed to delete event');
    }
  };

  // Reset form
  const resetForm = () => {
    setEventForm({
      title: '',
      description: '',
      date: '',
      time: '',
      category: 'personal',
      color: '#10b981'
    });
    setIsEditMode(false);
    setCurrentEvent(null);
  };

  // Open event dialog for editing
  const openEditDialog = (event) => {
    setCurrentEvent(event);
    setEventForm({
      title: event.title,
      description: event.description || '',
      date: event.date,
      time: event.time || '',
      category: event.category,
      color: event.color
    });
    setIsEditMode(true);
    setIsEventDialogOpen(true);
  };

  // Open event dialog for creating
  const openCreateDialog = () => {
    resetForm();
    // Ensure selectedDate is valid before formatting
    const dateStr = selectedDate && !isNaN(selectedDate.getTime()) 
      ? format(selectedDate, 'yyyy-MM-dd') 
      : format(new Date(), 'yyyy-MM-dd');
      
    setEventForm({
      ...eventForm,
      date: dateStr
    });
    setIsEventDialogOpen(true);
  };

  // Handle date selection
  const handleDateSelect = (date) => {
    // Validate the selected date
    if (!date || isNaN(date.getTime())) {
      console.error('Invalid date selected:', date);
      return;
    }
    setSelectedDate(date);
    loadEventsForDate(date);
  };

  // Handle category change
  const handleCategoryChange = (category) => {
    setEventForm({
      ...eventForm,
      category,
      color: EVENT_CATEGORIES[category].color
    });
  };

  // Check if date has events
  const dateHasEvents = (date) => {
    if (!date || isNaN(date.getTime())) {
      return false;
    }
    const dateStr = format(date, 'yyyy-MM-dd');
    return events.some(event => event.date === dateStr);
  };

  useEffect(() => {
    loadEvents();
    loadEventsForDate(selectedDate);
  }, []);

  useEffect(() => {
    loadEventsForDate(selectedDate);
  }, [selectedDate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <Toaster />
      
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <CalendarIcon className="w-8 h-8 text-blue-600" />
            Personal Calendar
          </h1>
          <p className="text-slate-600 mt-1">Organize your schedule with ease</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Calendar Section */}
          <div className="lg:col-span-2">
            <Card className="shadow-lg border-0 bg-white">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl text-slate-800">Calendar View</CardTitle>
                <CardDescription>Select a date to view and manage events</CardDescription>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={handleDateSelect}
                  className="rounded-lg border-0"
                  modifiers={{
                    hasEvents: (date) => dateHasEvents(date)
                  }}
                  modifiersStyles={{
                    hasEvents: {
                      backgroundColor: '#dbeafe',
                      color: '#1e40af',
                      fontWeight: 'bold'
                    }
                  }}
                  data-testid="calendar-component"
                />
              </CardContent>
            </Card>
          </div>

          {/* Events Section */}
          <div>
            <Card className="shadow-lg border-0 bg-white">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-xl text-slate-800">
                      {selectedDate && !isNaN(selectedDate.getTime()) 
                        ? format(selectedDate, 'EEEE, MMMM d') 
                        : 'Select a date'}
                    </CardTitle>
                    <CardDescription>{selectedDateEvents.length} events scheduled</CardDescription>
                  </div>
                  <Button 
                    onClick={openCreateDialog}
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    data-testid="add-event-button"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Event
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {selectedDateEvents.length === 0 ? (
                  <div className="text-center py-8" data-testid="no-events-message">
                    <CalendarIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500">No events scheduled for this day</p>
                    <Button 
                      variant="outline" 
                      onClick={openCreateDialog}
                      className="mt-3"
                      data-testid="create-first-event-button"
                    >
                      Create your first event
                    </Button>
                  </div>
                ) : (
                  selectedDateEvents
                    .sort((a, b) => (a.time || '00:00').localeCompare(b.time || '00:00'))
                    .map((event) => (
                      <div 
                        key={event.id} 
                        className="p-4 rounded-lg border-l-4 bg-slate-50 hover:bg-slate-100 transition-colors"
                        style={{ borderLeftColor: event.color }}
                        data-testid={`event-${event.id}`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-semibold text-slate-800 mb-1">{event.title}</h4>
                            {event.description && (
                              <p className="text-slate-600 text-sm mb-2">{event.description}</p>
                            )}
                            <div className="flex items-center gap-3 text-xs text-slate-500">
                              {event.time && (
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {event.time}
                                </span>
                              )}
                              <Badge 
                                variant="outline" 
                                className="text-xs"
                                style={{ 
                                  borderColor: event.color, 
                                  color: event.color,
                                  backgroundColor: `${event.color}10`
                                }}
                              >
                                {EVENT_CATEGORIES[event.category]?.name || event.category}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex gap-2 ml-3">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => openEditDialog(event)}
                              data-testid={`edit-event-${event.id}`}
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => deleteEvent(event.id)}
                              className="text-red-600 hover:text-red-700"
                              data-testid={`delete-event-${event.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Event Dialog */}
      <Dialog open={isEventDialogOpen} onOpenChange={setIsEventDialogOpen}>
        <DialogContent className="sm:max-w-md" data-testid="event-dialog">
          <DialogHeader>
            <DialogTitle>
              {isEditMode ? 'Edit Event' : 'Create New Event'}
            </DialogTitle>
            <DialogDescription>
              {isEditMode ? 'Update your event details below.' : 'Add a new event to your calendar.'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="title">Event Title</Label>
              <Input
                id="title"
                value={eventForm.title}
                onChange={(e) => setEventForm({...eventForm, title: e.target.value})}
                placeholder="Enter event title"
                data-testid="event-title-input"
              />
            </div>
            
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={eventForm.description}
                onChange={(e) => setEventForm({...eventForm, description: e.target.value})}
                placeholder="Enter event description (optional)"
                className="resize-none"
                rows={3}
                data-testid="event-description-input"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={eventForm.date}
                  onChange={(e) => setEventForm({...eventForm, date: e.target.value})}
                  data-testid="event-date-input"
                />
              </div>
              
              <div>
                <Label htmlFor="time">Time</Label>
                <Input
                  id="time"
                  type="time"
                  value={eventForm.time}
                  onChange={(e) => setEventForm({...eventForm, time: e.target.value})}
                  data-testid="event-time-input"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="category">Category</Label>
              <Select value={eventForm.category} onValueChange={handleCategoryChange}>
                <SelectTrigger data-testid="event-category-select">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(EVENT_CATEGORIES).map(([key, cat]) => (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: cat.color }}
                        />
                        {cat.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex gap-3 pt-4">
              <Button 
                onClick={() => setIsEventDialogOpen(false)}
                variant="outline"
                className="flex-1"
                data-testid="cancel-event-button"
              >
                Cancel
              </Button>
              <Button 
                onClick={isEditMode ? updateEvent : createEvent}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
                disabled={!eventForm.title.trim()}
                data-testid="save-event-button"
              >
                {isEditMode ? 'Update Event' : 'Create Event'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default App;
