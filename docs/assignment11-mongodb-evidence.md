# Assignment 11 MongoDB evidence

I ran both queries in `mongosh` inside the Compose container against the `readinglist` database.

## User document

PowerShell from `server/`:

```powershell
docker compose -f ..\compose.yaml exec -T mongo mongosh readinglist --quiet --eval 'const user = db.users.findOne(); if (user) { user.hasPasswordHash = Boolean(user.passwordHash); user.hasPlaintextPassword = user.password !== undefined; delete user.passwordHash; delete user.password; } printjson(user)'
```

```text
{
  _id: ObjectId('6b174198b9f87777c3a7dc31'),
  email: 'reader1@example.com',
  role: 'user',
  __v: 0,
  createdAt: ISODate('2026-12-07T23:30:32.781Z'),
  updatedAt: ISODate('2026-12-07T23:30:32.781Z'),
  hasPasswordHash: true,
  hasPlaintextPassword: false
}
```

The booleans were added to the printout to show that the database stores a password hash and that the plaintext password field is absent.

## Book document

```powershell
docker compose -f ..\compose.yaml exec -T mongo mongosh readinglist --quiet --eval 'printjson(db.books.findOne())'
```

```text
{
  _id: ObjectId('6b174198b9f87777c3a7dc38'),
  title: 'The Hobbit',
  author: ObjectId('6b174198b9f87777c3a7dc34'),
  owner: ObjectId('6b174198b9f87777c3a7dc31'),
  year: 1937,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: [
    'adventure',
    'classic'
  ],
  __v: 0,
  createdAt: ISODate('2026-12-07T23:30:32.795Z'),
  updatedAt: ISODate('2026-12-07T23:30:32.795Z')
}
```

The book stores two separate references. `author` points to the author document and `owner` points to the user document. The book’s owner matches Reader 1’s `_id` above.
