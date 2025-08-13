import { db } from '../db';
import { notesTable } from '../db/schema';
import { type GetNoteInput, type Note } from '../schema';
import { eq } from 'drizzle-orm';

export const getNote = async (input: GetNoteInput): Promise<Note | null> => {
  try {
    // Query the database for the note by ID
    const result = await db.select()
      .from(notesTable)
      .where(eq(notesTable.id, input.id))
      .execute();

    // Return null if note not found
    if (result.length === 0) {
      return null;
    }

    // Return the found note
    return result[0];
  } catch (error) {
    console.error('Note retrieval failed:', error);
    throw error;
  }
};