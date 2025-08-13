import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { notesTable } from '../db/schema';
import { type CreateNoteInput } from '../schema';
import { createNote } from '../handlers/create_note';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: CreateNoteInput = {
  title: 'Test Note',
  content: 'This is a test note content'
};

describe('createNote', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a note', async () => {
    const result = await createNote(testInput);

    // Basic field validation
    expect(result.title).toEqual('Test Note');
    expect(result.content).toEqual('This is a test note content');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save note to database', async () => {
    const result = await createNote(testInput);

    // Query using proper drizzle syntax
    const notes = await db.select()
      .from(notesTable)
      .where(eq(notesTable.id, result.id))
      .execute();

    expect(notes).toHaveLength(1);
    expect(notes[0].title).toEqual('Test Note');
    expect(notes[0].content).toEqual('This is a test note content');
    expect(notes[0].created_at).toBeInstanceOf(Date);
    expect(notes[0].updated_at).toBeInstanceOf(Date);
  });

  it('should create note with empty content', async () => {
    const inputWithEmptyContent: CreateNoteInput = {
      title: 'Empty Content Note',
      content: ''
    };

    const result = await createNote(inputWithEmptyContent);

    expect(result.title).toEqual('Empty Content Note');
    expect(result.content).toEqual('');
    expect(result.id).toBeDefined();
  });

  it('should create multiple notes with unique IDs', async () => {
    const firstNote = await createNote({
      title: 'First Note',
      content: 'First content'
    });

    const secondNote = await createNote({
      title: 'Second Note',
      content: 'Second content'
    });

    expect(firstNote.id).not.toEqual(secondNote.id);
    expect(firstNote.title).toEqual('First Note');
    expect(secondNote.title).toEqual('Second Note');

    // Verify both notes exist in database
    const allNotes = await db.select()
      .from(notesTable)
      .execute();

    expect(allNotes).toHaveLength(2);
    expect(allNotes.map(note => note.title)).toContain('First Note');
    expect(allNotes.map(note => note.title)).toContain('Second Note');
  });

  it('should set timestamps correctly', async () => {
    const beforeCreation = new Date();
    const result = await createNote(testInput);
    const afterCreation = new Date();

    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.created_at.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result.created_at.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
    expect(result.updated_at.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result.updated_at.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
  });

  it('should handle long title and content', async () => {
    const longInput: CreateNoteInput = {
      title: 'A'.repeat(1000), // Very long title
      content: 'B'.repeat(5000) // Very long content
    };

    const result = await createNote(longInput);

    expect(result.title).toEqual(longInput.title);
    expect(result.content).toEqual(longInput.content);
    expect(result.id).toBeDefined();
  });
});