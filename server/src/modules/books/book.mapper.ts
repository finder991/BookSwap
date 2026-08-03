export interface BookOwnerDto {
  id: string;
  name: string;
}

export interface BookDto {
  id: string;
  name: string;
  author: string;
  photoUrl: string | null;
  ownerId: string;
  owner: BookOwnerDto;
  createdAt: Date;
}

interface BookWithOwner {
  id: string;
  name: string;
  author: string;
  photoUrl: string | null;
  ownerId: string;
  createdAt: Date;
  owner: BookOwnerDto;
}

export const toBookDto = (book: BookWithOwner): BookDto => ({
  id: book.id,
  name: book.name,
  author: book.author,
  photoUrl: book.photoUrl,
  ownerId: book.ownerId,
  owner: { id: book.owner.id, name: book.owner.name },
  createdAt: book.createdAt,
});
