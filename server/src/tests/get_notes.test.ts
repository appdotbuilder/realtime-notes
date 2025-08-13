import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { notesTable } from '../db/schema';
import { type CreateNoteInput } from '../schema';
import { getNotes } from '../handlers/get_notes';

describe('getNotes', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return an empty array when no notes exist', async () => {
    const result = await getNotes();
    
    expect(result).toEqual([]);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return all notes ordered by creation date (newest first)', async () => {
    // Create test notes with slight delays to ensure different timestamps
    const firstNote = await db.insert(notesTable)
      .values({
        title: 'First Note',
        content: 'Content of first note'
      })
      .returning()
      .execute();

    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    const secondNote = await db.insert(notesTable)
      .values({
        title: 'Second Note', 
        content: 'Content of second note'
      })
      .returning()
      .execute();

    await new Promise(resolve => setTimeout(resolve, 10));

    const thirdNote = await db.insert(notesTable)
      .values({
        title: 'Third Note',
        content: 'Content of third note'
      })
      .returning()
      .execute();

    const result = await getNotes();

    expect(result).toHaveLength(3);
    
    // Verify ordering - newest first
    expect(result[0].title).toBe('Third Note');
    expect(result[1].title).toBe('Second Note');
    expect(result[2].title).toBe('First Note');

    // Verify all required fields are present
    result.forEach(note => {
      expect(note.id).toBeDefined();
      expect(typeof note.id).toBe('number');
      expect(note.title).toBeDefined();
      expect(typeof note.title).toBe('string');
      expect(note.content).toBeDefined();
      expect(typeof note.content).toBe('string');
      expect(note.created_at).toBeInstanceOf(Date);
      expect(note.updated_at).toBeInstanceOf(Date);
    });

    // Verify timestamps are in descending order (newest first)
    for (let i = 0; i < result.length - 1; i++) {
      expect(result[i].created_at >= result[i + 1].created_at).toBe(true);
    }
  });

  it('should return single note correctly', async () => {
    const noteData = {
      title: 'Single Test Note',
      content: 'This is a single test note content'
    };

    await db.insert(notesTable)
      .values(noteData)
      .execute();

    const result = await getNotes();

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe(noteData.title);
    expect(result[0].content).toBe(noteData.content);
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle notes with empty content', async () => {
    await db.insert(notesTable)
      .values({
        title: 'Note with Empty Content',
        content: ''
      })
      .execute();

    const result = await getNotes();

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Note with Empty Content');
    expect(result[0].content).toBe('');
  });

  it('should handle notes with long content', async () => {
    const longContent = 'A'.repeat(1000); // 1000 character string
    
    await db.insert(notesTable)
      .values({
        title: 'Note with Long Content',
        content: longContent
      })
      .execute();

    const result = await getNotes();

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Note with Long Content');
    expect(result[0].content).toBe(longContent);
    expect(result[0].content.length).toBe(1000);
  });
});