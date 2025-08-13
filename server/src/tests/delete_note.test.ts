import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { notesTable } from '../db/schema';
import { type DeleteNoteInput } from '../schema';
import { deleteNote } from '../handlers/delete_note';
import { eq } from 'drizzle-orm';

describe('deleteNote', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing note', async () => {
    // Create a test note first
    const createdNote = await db.insert(notesTable)
      .values({
        title: 'Test Note',
        content: 'This is a test note'
      })
      .returning()
      .execute();

    const noteId = createdNote[0].id;

    // Test input
    const testInput: DeleteNoteInput = {
      id: noteId
    };

    // Delete the note
    const result = await deleteNote(testInput);

    // Verify result
    expect(result.success).toBe(true);
    expect(result.id).toBe(noteId);
  });

  it('should remove note from database', async () => {
    // Create a test note first
    const createdNote = await db.insert(notesTable)
      .values({
        title: 'Test Note to Delete',
        content: 'This note will be deleted'
      })
      .returning()
      .execute();

    const noteId = createdNote[0].id;

    // Verify note exists before deletion
    const notesBeforeDelete = await db.select()
      .from(notesTable)
      .where(eq(notesTable.id, noteId))
      .execute();

    expect(notesBeforeDelete).toHaveLength(1);
    expect(notesBeforeDelete[0].title).toBe('Test Note to Delete');

    // Delete the note
    const testInput: DeleteNoteInput = {
      id: noteId
    };

    await deleteNote(testInput);

    // Verify note no longer exists in database
    const notesAfterDelete = await db.select()
      .from(notesTable)
      .where(eq(notesTable.id, noteId))
      .execute();

    expect(notesAfterDelete).toHaveLength(0);
  });

  it('should throw error when note does not exist', async () => {
    const testInput: DeleteNoteInput = {
      id: 999999 // Non-existent ID
    };

    // Should throw an error for non-existent note
    await expect(deleteNote(testInput)).rejects.toThrow(/not found/i);
  });

  it('should not affect other notes when deleting one note', async () => {
    // Create multiple test notes
    const note1 = await db.insert(notesTable)
      .values({
        title: 'Note 1',
        content: 'First note'
      })
      .returning()
      .execute();

    const note2 = await db.insert(notesTable)
      .values({
        title: 'Note 2',
        content: 'Second note'
      })
      .returning()
      .execute();

    const note3 = await db.insert(notesTable)
      .values({
        title: 'Note 3',
        content: 'Third note'
      })
      .returning()
      .execute();

    // Delete the middle note
    const testInput: DeleteNoteInput = {
      id: note2[0].id
    };

    await deleteNote(testInput);

    // Verify other notes still exist
    const remainingNotes = await db.select()
      .from(notesTable)
      .execute();

    expect(remainingNotes).toHaveLength(2);
    
    const remainingIds = remainingNotes.map(note => note.id);
    expect(remainingIds).toContain(note1[0].id);
    expect(remainingIds).toContain(note3[0].id);
    expect(remainingIds).not.toContain(note2[0].id);
  });

  it('should handle deletion with proper error logging', async () => {
    // Create a note to test with
    const createdNote = await db.insert(notesTable)
      .values({
        title: 'Error Test Note',
        content: 'Testing error handling'
      })
      .returning()
      .execute();

    const noteId = createdNote[0].id;

    // First, delete the note successfully
    await deleteNote({ id: noteId });

    // Try to delete the same note again - should throw error
    await expect(deleteNote({ id: noteId })).rejects.toThrow(/not found/i);
  });
});