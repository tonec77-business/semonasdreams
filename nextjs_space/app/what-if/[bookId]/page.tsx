import BookBranchesContent from './book-branches-content';

export default function BookBranchesPage({ params }: { params: { bookId: string } }) {
  return <BookBranchesContent bookId={params.bookId} />;
}
