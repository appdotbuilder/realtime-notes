import { EventEmitter } from 'events';
import { type NoteEvent } from '../schema';
import { observable } from '@trpc/server/observable';

// Global event emitter for note events - in production, use Redis or similar
const noteEventEmitter = new EventEmitter();

// Event names for different note operations
const NOTE_EVENTS = {
  CREATED: 'note:created',
  UPDATED: 'note:updated',
  DELETED: 'note:deleted'
} as const;

/**
 * Creates a real-time subscription for note events
 * Emits events when notes are created, updated, or deleted
 */
export function subscribeToNoteEvents() {
  return observable<NoteEvent>((emit) => {
    // Event handlers for different note operations
    const handleNoteCreated = (event: NoteEvent) => {
      emit.next(event);
    };

    const handleNoteUpdated = (event: NoteEvent) => {
      emit.next(event);
    };

    const handleNoteDeleted = (event: NoteEvent) => {
      emit.next(event);
    };

    // Set up event listeners
    noteEventEmitter.on(NOTE_EVENTS.CREATED, handleNoteCreated);
    noteEventEmitter.on(NOTE_EVENTS.UPDATED, handleNoteUpdated);
    noteEventEmitter.on(NOTE_EVENTS.DELETED, handleNoteDeleted);

    // Cleanup function - remove listeners when subscription ends
    return () => {
      noteEventEmitter.off(NOTE_EVENTS.CREATED, handleNoteCreated);
      noteEventEmitter.off(NOTE_EVENTS.UPDATED, handleNoteUpdated);
      noteEventEmitter.off(NOTE_EVENTS.DELETED, handleNoteDeleted);
    };
  });
}

/**
 * Emits a note created event
 * This should be called from create note handlers
 */
export function emitNoteCreated(note: NoteEvent['note']) {
  if (!note) return;
  
  const event: NoteEvent = {
    type: 'created',
    note,
    noteId: note.id
  };
  
  noteEventEmitter.emit(NOTE_EVENTS.CREATED, event);
}

/**
 * Emits a note updated event
 * This should be called from update note handlers
 */
export function emitNoteUpdated(note: NoteEvent['note']) {
  if (!note) return;
  
  const event: NoteEvent = {
    type: 'updated',
    note,
    noteId: note.id
  };
  
  noteEventEmitter.emit(NOTE_EVENTS.UPDATED, event);
}

/**
 * Emits a note deleted event
 * This should be called from delete note handlers
 */
export function emitNoteDeleted(noteId: number) {
  const event: NoteEvent = {
    type: 'deleted',
    note: null,
    noteId
  };
  
  noteEventEmitter.emit(NOTE_EVENTS.DELETED, event);
}

// Export the event emitter for testing purposes
export { noteEventEmitter };