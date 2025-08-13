import { db } from '../db';
import { notesTable } from '../db/schema';
import { type Note } from '../schema';
import { desc } from 'drizzle-orm';

export const getNotes = async (): Promise<Note[]> => {
  try {
    // Fetch all notes ordered by creation date (newest first)
    const results = await db.select()
      .from(notesTable)
      .orderBy(desc(notesTable.created_at))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch notes:', error);
    throw error;
  }
};