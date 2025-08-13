import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { notesTable } from '../db/schema';
import { type GetNoteInput } from '../schema';
import { getNote } from '../handlers/get_note';

describe('getNote', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return a note when it exists', async () => {
    // Create a test note first
    const createdNote = await db.insert(notesTable)
      .values({
        title: 'Test Note',
        content: 'This is a test note content'
      })
      .returning()
      .execute();

    const testInput: GetNoteInput = {
      id: createdNote[0].id
    };

    const result = await getNote(testInput);

    // Verify the note was found and has correct data
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdNote[0].id);
    expect(result!.title).toEqual('Test Note');
    expect(result!.content).toEqual('This is a test note content');
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when note does not exist', async () => {
    const testInput: GetNoteInput = {
      id: 999 // Non-existent ID
    };

    const result = await getNote(testInput);

    expect(result).toBeNull();
  });

  it('should return the correct note when multiple notes exist', async () => {
    // Create multiple test notes
    const note1 = await db.insert(notesTable)
      .values({
        title: 'First Note',
        content: 'Content of first note'
      })
      .returning()
      .execute();

    const note2 = await db.insert(notesTable)
      .values({
        title: 'Second Note',
        content: 'Content of second note'
      })
      .returning()
      .execute();

    const note3 = await db.insert(notesTable)
      .values({
        title: 'Third Note',
        content: 'Content of third note'
      })
      .returning()
      .execute();

    // Test retrieving the second note
    const testInput: GetNoteInput = {
      id: note2[0].id
    };

    const result = await getNote(testInput);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(note2[0].id);
    expect(result!.title).toEqual('Second Note');
    expect(result!.content).toEqual('Content of second note');
    
    // Ensure we didn't get the wrong note
    expect(result!.title).not.toEqual('First Note');
    expect(result!.title).not.toEqual('Third Note');
  });

  it('should handle notes with empty content', async () => {
    // Create a note with empty content
    const createdNote = await db.insert(notesTable)
      .values({
        title: 'Note with Empty Content',
        content: ''
      })
      .returning()
      .execute();

    const testInput: GetNoteInput = {
      id: createdNote[0].id
    };

    const result = await getNote(testInput);

    expect(result).not.toBeNull();
    expect(result!.title).toEqual('Note with Empty Content');
    expect(result!.content).toEqual('');
  });

  it('should preserve timestamp fields correctly', async () => {
    // Create a note and wait a moment
    const createdNote = await db.insert(notesTable)
      .values({
        title: 'Timestamp Test Note',
        content: 'Testing timestamp preservation'
      })
      .returning()
      .execute();

    const testInput: GetNoteInput = {
      id: createdNote[0].id
    };

    const result = await getNote(testInput);

    expect(result).not.toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
    
    // Verify the timestamps match what was created
    expect(result!.created_at.getTime()).toEqual(createdNote[0].created_at.getTime());
    expect(result!.updated_at.getTime()).toEqual(createdNote[0].updated_at.getTime());
  });
});