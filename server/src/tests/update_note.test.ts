import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { notesTable } from '../db/schema';
import { type UpdateNoteInput, type CreateNoteInput } from '../schema';
import { updateNote } from '../handlers/update_note';
import { eq } from 'drizzle-orm';

// Helper function to create a test note
const createTestNote = async (noteData: CreateNoteInput) => {
  const result = await db.insert(notesTable)
    .values({
      title: noteData.title,
      content: noteData.content
    })
    .returning()
    .execute();
  return result[0];
};

describe('updateNote', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update note title only', async () => {
    // Create initial note
    const initialNote = await createTestNote({
      title: 'Original Title',
      content: 'Original content'
    });

    const updateInput: UpdateNoteInput = {
      id: initialNote.id,
      title: 'Updated Title'
    };

    const result = await updateNote(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(initialNote.id);
    expect(result.title).toEqual('Updated Title');
    expect(result.content).toEqual('Original content'); // Should remain unchanged
    expect(result.created_at).toEqual(initialNote.created_at); // Should be preserved
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(initialNote.updated_at.getTime());
  });

  it('should update note content only', async () => {
    // Create initial note
    const initialNote = await createTestNote({
      title: 'Original Title',
      content: 'Original content'
    });

    const updateInput: UpdateNoteInput = {
      id: initialNote.id,
      content: 'Updated content'
    };

    const result = await updateNote(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(initialNote.id);
    expect(result.title).toEqual('Original Title'); // Should remain unchanged
    expect(result.content).toEqual('Updated content');
    expect(result.created_at).toEqual(initialNote.created_at); // Should be preserved
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(initialNote.updated_at.getTime());
  });

  it('should update both title and content', async () => {
    // Create initial note
    const initialNote = await createTestNote({
      title: 'Original Title',
      content: 'Original content'
    });

    const updateInput: UpdateNoteInput = {
      id: initialNote.id,
      title: 'Updated Title',
      content: 'Updated content'
    };

    const result = await updateNote(updateInput);

    // Verify all updated fields
    expect(result.id).toEqual(initialNote.id);
    expect(result.title).toEqual('Updated Title');
    expect(result.content).toEqual('Updated content');
    expect(result.created_at).toEqual(initialNote.created_at); // Should be preserved
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(initialNote.updated_at.getTime());
  });

  it('should save updated note to database', async () => {
    // Create initial note
    const initialNote = await createTestNote({
      title: 'Original Title',
      content: 'Original content'
    });

    const updateInput: UpdateNoteInput = {
      id: initialNote.id,
      title: 'Database Updated Title',
      content: 'Database updated content'
    };

    await updateNote(updateInput);

    // Query database directly to verify persistence
    const notes = await db.select()
      .from(notesTable)
      .where(eq(notesTable.id, initialNote.id))
      .execute();

    expect(notes).toHaveLength(1);
    const savedNote = notes[0];
    expect(savedNote.title).toEqual('Database Updated Title');
    expect(savedNote.content).toEqual('Database updated content');
    expect(savedNote.created_at).toEqual(initialNote.created_at);
    expect(savedNote.updated_at).toBeInstanceOf(Date);
    expect(savedNote.updated_at.getTime()).toBeGreaterThan(initialNote.updated_at.getTime());
  });

  it('should throw error when note does not exist', async () => {
    const updateInput: UpdateNoteInput = {
      id: 999999, // Non-existent ID
      title: 'This should fail'
    };

    await expect(updateNote(updateInput)).rejects.toThrow(/note with id 999999 not found/i);
  });

  it('should update updated_at timestamp even with no field changes', async () => {
    // Create initial note
    const initialNote = await createTestNote({
      title: 'Original Title',
      content: 'Original content'
    });

    // Wait a bit to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const updateInput: UpdateNoteInput = {
      id: initialNote.id
      // No title or content provided - only timestamp should update
    };

    const result = await updateNote(updateInput);

    // Verify timestamp was updated even without field changes
    expect(result.id).toEqual(initialNote.id);
    expect(result.title).toEqual('Original Title'); // Unchanged
    expect(result.content).toEqual('Original content'); // Unchanged
    expect(result.created_at).toEqual(initialNote.created_at); // Preserved
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(initialNote.updated_at.getTime());
  });

  it('should handle empty string updates correctly', async () => {
    // Create initial note
    const initialNote = await createTestNote({
      title: 'Original Title',
      content: 'Original content'
    });

    const updateInput: UpdateNoteInput = {
      id: initialNote.id,
      title: '',
      content: ''
    };

    const result = await updateNote(updateInput);

    // Verify empty strings are applied correctly
    expect(result.id).toEqual(initialNote.id);
    expect(result.title).toEqual('');
    expect(result.content).toEqual('');
    expect(result.created_at).toEqual(initialNote.created_at);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(initialNote.updated_at.getTime());
  });
});