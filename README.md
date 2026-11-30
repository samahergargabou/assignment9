# Reading List — Assignment 10

A Reading List app with persistent storage in MongoDB. Books store author references and embedded tags. The React app supports searching, filtering, sorting, paging, reading status, ratings, statistics, and author management.

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React, Vite, JavaScript, CSS, and the Fetch API |
| Backend | Node.js LTS, Express 5, Mongoose 9, and ES modules |
| Database | MongoDB 8, Docker Compose, and mongosh |
| Testing | curl and mongosh |

## Setup

Install the current Node.js LTS release and start Docker Desktop. Open PowerShell in the repository root and start MongoDB.

~~~powershell
docker compose up -d
docker compose exec mongo mongosh --quiet --eval 'db.runCommand({ ping: 1 })'
~~~

MongoDB is available at `127.0.0.1:27017`. The `mongo-data` named volume stores its files at `/data/db` in the container.

### Express server

From the repository root, open a terminal and run:

~~~powershell
cd server
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run seed
npm run dev
~~~

Run `npm run seed` to load four authors and eight books. It clears both collections first, so run it when you want to reset the demo database. `npm start` starts the server without watch mode. The API listens on `http://localhost:3000` after Mongoose connects and initializes the indexes.

### React client

In a second terminal opened at the repository root, run:

~~~powershell
cd client
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev -- --port 5173 --strictPort
~~~

Open `http://localhost:5173`.

| Variable | Local file | Default development value |
| --- | --- | --- |
| `PORT` | `server/.env` | `3000` |
| `CLIENT_ORIGIN` | `server/.env` | `http://localhost:5173` |
| `MONGODB_URI` | `server/.env` | `mongodb://127.0.0.1:27017/readinglist` |
| `VITE_API_URL` | `client/.env` | `http://localhost:3000/api` |

The committed `.env.example` files document these settings. The local `.env` files and installed dependencies are ignored by Git.

## File organization

| Path | Purpose |
| --- | --- |
| `compose.yaml` | Runs MongoDB 8 with a loopback port and persistent volume |
| `server/server.js` | Connects to MongoDB, registers API routes, validates requests, and translates database errors |
| `server/models/Author.js` | Author schema, timestamps, and unique name index |
| `server/models/Book.js` | Book schema, embedded tags, Author reference, and compound unique index |
| `server/models/toJSON.js` | Shared JSON transform that exposes `id` and removes `_id` and `__v` |
| `server/seed.js` | Resets the demo collections and inserts related data |
| `client/src/api/request.js` | Shared Fetch helper, response headers, and validation error messages |
| `client/src/api/books.js` and `client/src/api/authors.js` | Books, statistics, and Authors API calls |
| `client/src/App.jsx` | Loads data, handles changes, and displays the list, pagination, and statistics |
| `client/src/components/` | Book form, filters, and author management |

MongoDB treats `null` as lower than numbers when sorting by rating. Unrated books appear first in ascending order and last in descending order. [MongoDB sort order](https://www.mongodb.com/docs/v8.0/reference/bson-type-comparison-order/)

## curl evidence

I captured these responses with `curl.exe --include`. The list response has one item because of `limit=1`, and `X-Total-Count: 2` reports the number of matches before pagination. The statistics total increased from eight to nine after I created the temporary book.

### 1. Filtered and sorted page

`GET /api/books?genre=fantasy&sort=title&limit=1`

~~~http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
X-Total-Count: 2
Content-Type: application/json; charset=utf-8
Content-Length: 295
ETag: W/"127-jRzCCzYBUkestfDX+ptiFsWXJR4"
Date: Mon, 30 Nov 2026 22:05:02 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"The Fellowship of the Ring","author":{"name":"J.R.R. Tolkien","id":"6b0ded1d946938f7957f7d78"},"year":1954,"genre":"fantasy","read":false,"rating":null,"tags":["adventure"],"createdAt":"2026-11-30T21:39:41.934Z","updatedAt":"2026-11-30T21:39:41.934Z","id":"6b0ded1d946938f7957f7d7d"}]
~~~

### 2. One book with populated author

`GET /api/books/6b0ded1d946938f7957f7d7c`

~~~http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 283
ETag: W/"11b-DkxLn2ZaahXKRyhjjrnlUOceZTQ"
Date: Mon, 30 Nov 2026 22:01:52 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"The Hobbit","author":{"name":"J.R.R. Tolkien","id":"6b0ded1d946938f7957f7d78"},"year":1937,"genre":"fantasy","read":true,"rating":5,"tags":["adventure","classic"],"createdAt":"2026-11-30T21:39:41.933Z","updatedAt":"2026-11-30T21:39:41.933Z","id":"6b0ded1d946938f7957f7d7c"}
~~~

### 3. Statistics before adding a book

`GET /api/stats`

~~~http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 113
ETag: W/"71-buMkXVX2amNEl2io4lWIBA+XEG8"
Date: Mon, 30 Nov 2026 22:15:57 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":3,"unread":5,"averageRating":4.333333333333333,"byGenre":{"fantasy":2,"fiction":2,"science":4}}
~~~

### 4. Create a book

`POST /api/books`

Request body

~~~json
{"title":"Database Test a144decb","author":"6b0ded1d946938f7957f7d7b","year":2020,"genre":"fiction"}
~~~

~~~http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/books/6b0df59db5f8f99eea646db6
Content-Type: application/json; charset=utf-8
Content-Length: 274
ETag: W/"112-job3O24mQBh8YZdrcUvdjRMM2pI"
Date: Mon, 30 Nov 2026 22:15:57 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Database Test a144decb","author":{"name":"Carl Sagan","id":"6b0ded1d946938f7957f7d7b"},"year":2020,"genre":"fiction","read":false,"rating":null,"tags":[],"createdAt":"2026-11-30T22:15:57.314Z","updatedAt":"2026-11-30T22:15:57.314Z","id":"6b0df59db5f8f99eea646db6"}
~~~

### 5. Statistics after adding a book

`GET /api/stats`

~~~http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 113
ETag: W/"71-+S300Vrly4zOt4+YyZYwud94pLk"
Date: Mon, 30 Nov 2026 22:15:57 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":9,"read":3,"unread":6,"averageRating":4.333333333333333,"byGenre":{"fantasy":2,"fiction":3,"science":4}}
~~~

### 6. Duplicate book

`POST /api/books` with the same JSON body as the successful request.

~~~http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 60
ETag: W/"3c-ngMExS0VOaVrNTQrmrqEn4G1raI"
Date: Mon, 30 Nov 2026 22:15:57 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book with that title and author already exists"}
~~~

### 7. Invalid body with validation details

`POST /api/books`

Request body

~~~json
{"title":""}
~~~

~~~http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 125
ETag: W/"7d-QFrYepwLIux1ZpWwRT9XJ5iDnMU"
Date: Mon, 30 Nov 2026 23:25:56 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Path `year` is required.","Path `author` is required.","Path `title` is required."]}
~~~

### 8. Rating an unread book

`PATCH /api/books/6b0df59db5f8f99eea646db6`

Request body

~~~json
{"rating":4}
~~~

~~~http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 108
ETag: W/"6c-SvWA5kt8yDd/6ohaqbyGHg+HKlg"
Date: Mon, 30 Nov 2026 22:22:50 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["A rating must be an integer from 1 to 5 and requires a read book"]}
~~~

### 9. Malformed book ID

`GET /api/books/not-an-id`

~~~http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-b8Y5Y6vo6qbQane07iHn5KJzZdY"
Date: Mon, 30 Nov 2026 22:01:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid book ID"}
~~~

### 10. Valid book ID with no match

`GET /api/books/000000000000000000000000`

~~~http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 22:01:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
~~~

### 11. Nonexistent author reference

`POST /api/books`

Request body

~~~json
{"title":"Author reference test","author":"000000000000000000000000","year":2020}
~~~

~~~http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 40
ETag: W/"28-FkzcSOvbSTK8NZ9wsD0j8bOYg2g"
Date: Mon, 30 Nov 2026 23:25:56 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Choose an author that exists"}
~~~

### 12. Delete the temporary book

`DELETE /api/books/6b0df59db5f8f99eea646db6`

~~~http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Date: Mon, 30 Nov 2026 22:28:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5

~~~

### 13. Delete the same book again

`DELETE /api/books/6b0df59db5f8f99eea646db6`

~~~http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 22:28:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
~~~

### 14. Delete an author who still has books

`DELETE /api/authors/6b0ded1d946938f7957f7d78`

~~~http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 55
ETag: W/"37-D353Pe7P6Ls2vHxJ8x42via4/yc"
Date: Mon, 30 Nov 2026 23:31:11 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete an author who still has books"}
~~~

The API blocked deleting J.R.R. Tolkien because books still referenced him. I was able to delete Jane Austen in the app after deleting her books.

## mongosh evidence

I ran these commands inside the MongoDB container against `readinglist`.

### `db.books.findOne()`

~~~text
{
  _id: ObjectId('6b0ded1d946938f7957f7d7c'),
  title: 'The Hobbit',
  author: ObjectId('6b0ded1d946938f7957f7d78'),
  year: 1937,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: [ 'adventure', 'classic' ],
  __v: 0,
  createdAt: ISODate('2026-11-30T21:39:41.933Z'),
  updatedAt: ISODate('2026-11-30T21:39:41.933Z')
}
~~~

The `author` field holds an ObjectId that refers to a separate document. The `tags` array is stored directly on the book.

### `db.authors.findOne()`

~~~text
{
  _id: ObjectId('6b0ded1d946938f7957f7d78'),
  name: 'J.R.R. Tolkien',
  __v: 0,
  createdAt: ISODate('2026-11-30T21:39:41.920Z'),
  updatedAt: ISODate('2026-11-30T21:39:41.920Z')
}
~~~

Tolkien’s `_id` matches the `author` ObjectId in the book above.

### `db.books.getIndexes()`

~~~text
[
  { v: 2, key: { _id: 1 }, name: '_id_' },
  {
    v: 2,
    key: { title: 1, author: 1 },
    name: 'title_1_author_1',
    unique: true,
    collation: {
      locale: 'en',
      caseLevel: false,
      caseFirst: 'off',
      strength: 2,
      numericOrdering: false,
      alternate: 'non-ignorable',
      maxVariable: 'punct',
      normalization: false,
      backwards: false,
      version: '57.1'
    }
  }
]
~~~

`title_1_author_1` is the compound unique index. Its collation makes title comparisons case-insensitive. Two different authors can have a book with the same title.

## Reasoning questions

The duplicate-key, query-validation, population, and storage-path experiments used disposable MongoDB 7.0.28 data and Mongoose 9 in an isolated reproduction. The submitted Compose configuration uses MongoDB 8.

### 1. Persistence

In the isolated test, disconnecting and reconnecting the application left all 10 books in the database. Restarting MongoDB with the same data directory also kept all 10, while restarting it with a fresh directory and no seed data returned 0. In this project, `compose.yaml` mounts the named volume `mongo-data` at `/data/db`, so `docker compose down` followed by `up -d` should retain the data, while `down -v` followed by `up -d` should start with an empty volume. Those exact Docker commands were not run for this experiment. [Docker Compose down](https://docs.docker.com/reference/cli/docker/compose/down/)

### 2. Why is `unique` different from validation?

The API returned `409` when I submitted the same book twice. The isolated index test used `The Hobbit` and `THE HOBBIT` for the same author. Mongoose reported `MongoServerError` with code `11000`. The `unique` option defines a database index, so the database rejects the duplicate during the write, and my shared error handler maps the error code to `409 Conflict`. [Mongoose validation documentation](https://mongoosejs.com/docs/validation.html#the-unique-option-is-not-a-validator)

### 3. What happens with update validators?

Without options, `findByIdAndUpdate()` saved the future year `2076`. With `runValidators: true`, it rejected the next change to `2077` with a `ValidationError` on the maximum year, and the stored year remained `2076`. My `PUT` and `PATCH` routes load the document, apply the changes, and call `save()` so the rating check can use the document’s final read status and rating together. [Mongoose update validators](https://mongoosejs.com/docs/validation.html#update-validators)

### 4. What is the difference between an invalid ID and a missing document?

A malformed ID fails the ObjectId format check, so the API returns `400` before querying MongoDB. If a malformed value reaches a Mongoose query, casting can throw a `CastError`. A valid ObjectId that matches nothing makes `findById()` return `null`, which the API turns into `404`.

### 5. Why embed tags and reference authors?

Tags are short strings I use when displaying or filtering a book, so I keep them in the book document. An author can have several books, so a reference lets those books share one author record. If tags had their own descriptions and were managed across many books, I would consider making them references too.

### 6. What do the integrity check and `populate()` do?

In the isolated database, deleting a referenced author directly bypassed the API check. The book document still existed, and its populated author was `null`. A debug trace for ten books showed that `books.find` fetched the books and `authors.find` fetched their referenced authors together. The API’s paginated list also runs a separate count query for `X-Total-Count`. [Mongoose populate documentation](https://mongoosejs.com/docs/populate.html)

### 7. How do configuration and secrets work?

`server/.env.example` contains an example local MongoDB URI and is committed. The server also has a local fallback in code. The actual development or hosted URI goes in `server/.env`, which Git ignores, or in the server process environment. A classmate can supply a different URI through `MONGODB_URI` without editing the application.

## Self-study notes

- **Case-insensitive uniqueness.** I used a compound unique index on `title` and `author` with an English collation of strength 2. The index output and duplicate test show how the database enforces this rule. [MongoDB case-insensitive indexes](https://www.mongodb.com/docs/manual/core/index-case-insensitive/)
- **Statistics.** I selected only `read`, `rating`, and `genre` and calculated the totals in JavaScript because the app uses a small collection. MongoDB’s `$group` stage could move the counts and averages into the database for a larger collection. [MongoDB aggregation documentation](https://www.mongodb.com/docs/manual/reference/operator/aggregation/group/)
- **ObjectId checks.** `isValidObjectId()` tests whether Mongoose can cast a value. `isObjectIdOrHexString()` requires an ObjectId or a 24-character hex string and is used for route IDs. [Mongoose API](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.isObjectIdOrHexString())
- **Mongoose debugging.** A callback passed to `mongoose.set("debug", ...)` can record the collection and method for each database operation. This made it possible to count the queries triggered by `populate()` in the isolated test. [Mongoose debug documentation](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.set())
- **`lean()` and JSON.** `lean()` returns plain JavaScript objects. I use normal Mongoose documents for the API so the schema’s JSON transform runs when Express serializes them. [Mongoose lean documentation](https://mongoosejs.com/docs/tutorials/lean.html)
- **MongoDB logs.** `docker compose logs mongo` shows the output from the MongoDB service. Add `--follow` to watch for startup or connection messages. [Docker Compose logs](https://docs.docker.com/reference/cli/docker/compose/logs/)

## Challenges

- **Connecting React to the new response shape.** The API now returns an author object, so the list reads its `name` and the book form submits its `id`.
- **Removing the old data layer.** A stale import from the removed `booksStore.js` prevented Express from starting. Removing it let the MongoDB-backed routes load.
- **Keeping a valid page after deletion.** The response header reports the total number of matches. When a delete removes the last book on a page, the client uses the updated count to request the last available page.