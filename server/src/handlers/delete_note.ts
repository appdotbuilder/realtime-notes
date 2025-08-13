import { db } from '../db';
import { notesTable } from '../db/schema';
import { type DeleteNoteInput } from '../schema';
import { eq } from 'drizzle-orm';

export async function deleteNote(input: DeleteNoteInput): Promise<{ success: boolean; id: number }> {
  try {
    // First, check if the note exists
    const existingNote = await db.select()
      .from(notesTable)
      .where(eq(notesTable.id, input.id))
      .execute();

    if (existingNote.length === 0) {
      throw new Error(`Note with id ${input.id} not found`);
    }

    // Delete the note
    const result = await db.delete(notesTable)
      .where(eq(notesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Failed to delete note with id ${input.id}`);
    }

    return {
      success: true,
      id: input.id
    };
  } catch (error) {
    console.error('Note deletion failed:', error);
    throw error;
  }
}