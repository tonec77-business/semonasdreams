import { prisma } from './prisma';

/**
 * Check if a user has access to a book.
 * Returns the book if access is granted, null otherwise.
 * Access is granted if: user owns the book, or it's a public book in their library.
 */
export async function userCanAccessBook(userId: string, bookId: string) {
  const book = await prisma.book.findFirst({ where: { id: bookId } });
  if (!book) return null;

  // Owner always has access
  if (book.userId === userId) return book;

  // Public book in user's library
  if (book.isPublic) {
    const inLibrary = await prisma.userLibrary.findUnique({
      where: { userId_bookId: { userId, bookId: book.id } },
    });
    if (inLibrary) return book;
  }

  return null;
}
