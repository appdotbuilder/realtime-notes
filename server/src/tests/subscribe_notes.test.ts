import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { subscribeToNoteEvents, emitNoteCreated, emitNoteUpdated, emitNoteDeleted, noteEventEmitter } from '../handlers/subscribe_notes';
import { type Note, type NoteEvent } from '../schema';

// Test data
const testNote: Note = {
  id: 1,
  title: 'Test Note',
  content: 'This is a test note content',
  created_at: new Date(),
  updated_at: new Date()
};

const updatedTestNote: Note = {
  ...testNote,
  title: 'Updated Test Note',
  content: 'This is updated test note content',
  updated_at: new Date()
};

describe('subscribeToNoteEvents', () => {
  beforeEach(() => {
    // Clean up any existing listeners
    noteEventEmitter.removeAllListeners();
  });

  afterEach(() => {
    // Clean up after each test
    noteEventEmitter.removeAllListeners();
  });

  it('should create an observable subscription', () => {
    const subscription = subscribeToNoteEvents();
    expect(subscription).toBeDefined();
    expect(typeof subscription.subscribe).toBe('function');
  });

  it('should emit note created events', async () => {
    const receivedEvents: NoteEvent[] = [];
    
    const subscription = subscribeToNoteEvents();
    const unsubscribable = subscription.subscribe({
      next: (event) => {
        receivedEvents.push(event);
      },
      error: () => {},
      complete: () => {}
    });

    // Emit a created event
    emitNoteCreated(testNote);

    // Wait a tick for async processing
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(receivedEvents).toHaveLength(1);
    expect(receivedEvents[0].type).toBe('created');
    expect(receivedEvents[0].note).toEqual(testNote);
    expect(receivedEvents[0].noteId).toBe(testNote.id);

    unsubscribable.unsubscribe();
  });

  it('should emit note updated events', async () => {
    const receivedEvents: NoteEvent[] = [];
    
    const subscription = subscribeToNoteEvents();
    const unsubscribable = subscription.subscribe({
      next: (event) => {
        receivedEvents.push(event);
      },
      error: () => {},
      complete: () => {}
    });

    // Emit an updated event
    emitNoteUpdated(updatedTestNote);

    // Wait a tick for async processing
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(receivedEvents).toHaveLength(1);
    expect(receivedEvents[0].type).toBe('updated');
    expect(receivedEvents[0].note).toEqual(updatedTestNote);
    expect(receivedEvents[0].noteId).toBe(updatedTestNote.id);

    unsubscribable.unsubscribe();
  });

  it('should emit note deleted events', async () => {
    const receivedEvents: NoteEvent[] = [];
    
    const subscription = subscribeToNoteEvents();
    const unsubscribable = subscription.subscribe({
      next: (event) => {
        receivedEvents.push(event);
      },
      error: () => {},
      complete: () => {}
    });

    // Emit a deleted event
    emitNoteDeleted(testNote.id);

    // Wait a tick for async processing
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(receivedEvents).toHaveLength(1);
    expect(receivedEvents[0].type).toBe('deleted');
    expect(receivedEvents[0].note).toBeNull();
    expect(receivedEvents[0].noteId).toBe(testNote.id);

    unsubscribable.unsubscribe();
  });

  it('should handle multiple event types in sequence', async () => {
    const receivedEvents: NoteEvent[] = [];
    
    const subscription = subscribeToNoteEvents();
    const unsubscribable = subscription.subscribe({
      next: (event) => {
        receivedEvents.push(event);
      },
      error: () => {},
      complete: () => {}
    });

    // Emit multiple events
    emitNoteCreated(testNote);
    emitNoteUpdated(updatedTestNote);
    emitNoteDeleted(testNote.id);

    // Wait a tick for async processing
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(receivedEvents).toHaveLength(3);
    
    // Check created event
    expect(receivedEvents[0].type).toBe('created');
    expect(receivedEvents[0].note).toEqual(testNote);
    expect(receivedEvents[0].noteId).toBe(testNote.id);
    
    // Check updated event
    expect(receivedEvents[1].type).toBe('updated');
    expect(receivedEvents[1].note).toEqual(updatedTestNote);
    expect(receivedEvents[1].noteId).toBe(updatedTestNote.id);
    
    // Check deleted event
    expect(receivedEvents[2].type).toBe('deleted');
    expect(receivedEvents[2].note).toBeNull();
    expect(receivedEvents[2].noteId).toBe(testNote.id);

    unsubscribable.unsubscribe();
  });

  it('should support multiple subscribers', async () => {
    const subscriber1Events: NoteEvent[] = [];
    const subscriber2Events: NoteEvent[] = [];
    
    const subscription1 = subscribeToNoteEvents();
    const subscription2 = subscribeToNoteEvents();
    
    const unsubscribable1 = subscription1.subscribe({
      next: (event) => subscriber1Events.push(event),
      error: () => {},
      complete: () => {}
    });

    const unsubscribable2 = subscription2.subscribe({
      next: (event) => subscriber2Events.push(event),
      error: () => {},
      complete: () => {}
    });

    // Emit an event
    emitNoteCreated(testNote);

    // Wait a tick for async processing
    await new Promise(resolve => setTimeout(resolve, 0));

    // Both subscribers should receive the event
    expect(subscriber1Events).toHaveLength(1);
    expect(subscriber2Events).toHaveLength(1);
    expect(subscriber1Events[0]).toEqual(subscriber2Events[0]);

    unsubscribable1.unsubscribe();
    unsubscribable2.unsubscribe();
  });

  it('should properly clean up listeners on unsubscribe', async () => {
    const receivedEvents: NoteEvent[] = [];
    
    const subscription = subscribeToNoteEvents();
    const unsubscribable = subscription.subscribe({
      next: (event) => {
        receivedEvents.push(event);
      },
      error: () => {},
      complete: () => {}
    });

    // Emit an event - should be received
    emitNoteCreated(testNote);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(receivedEvents).toHaveLength(1);

    // Unsubscribe
    unsubscribable.unsubscribe();

    // Emit another event - should NOT be received
    emitNoteUpdated(updatedTestNote);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(receivedEvents).toHaveLength(1); // Still only 1 event

    // Verify no memory leaks by checking listener count
    const listenerCount = noteEventEmitter.listenerCount('note:created') + 
                         noteEventEmitter.listenerCount('note:updated') + 
                         noteEventEmitter.listenerCount('note:deleted');
    expect(listenerCount).toBe(0);
  });

  it('should handle null note for created event gracefully', async () => {
    const receivedEvents: NoteEvent[] = [];
    
    const subscription = subscribeToNoteEvents();
    const unsubscribable = subscription.subscribe({
      next: (event) => {
        receivedEvents.push(event);
      },
      error: () => {},
      complete: () => {}
    });

    // Emit created event with null note - should not emit anything
    emitNoteCreated(null);

    // Wait a tick for async processing
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(receivedEvents).toHaveLength(0);

    unsubscribable.unsubscribe();
  });

  it('should handle null note for updated event gracefully', async () => {
    const receivedEvents: NoteEvent[] = [];
    
    const subscription = subscribeToNoteEvents();
    const unsubscribable = subscription.subscribe({
      next: (event) => {
        receivedEvents.push(event);
      },
      error: () => {},
      complete: () => {}
    });

    // Emit updated event with null note - should not emit anything
    emitNoteUpdated(null);

    // Wait a tick for async processing
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(receivedEvents).toHaveLength(0);

    unsubscribable.unsubscribe();
  });
});