# Reading List | Assignment 11

Reading List is a multi-user app for tracking books, reading status, ratings, and tags. Each account has its own books and statistics. Authors are shared, and administrators can edit or delete authors.

The earlier setup and evidence are in the [Assignment 10 README](https://github.com/samahergargabou/assignment9/blob/assignment10-final/README.md).

## Tech stack

| Part | Tools |
| --- | --- |
| Client | React, React Router, Vite, JavaScript, and the Fetch API |
| API | Node.js LTS, Express 5, Mongoose 9, bcrypt, and jsonwebtoken |
| Database | MongoDB 8 through Docker Compose |
| Manual checks | curl, mongosh, and browser DevTools |

## Run locally

Start Docker Desktop and run these commands from the repository root in PowerShell:

```powershell
docker compose up -d
docker compose exec mongo mongosh --quiet --eval 'db.runCommand({ ping: 1 })'
```

### API

From the repository root:

```powershell
cd server
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Open `server/.env` and fill in the local values. To generate a random JWT secret, run `node -p "require('node:crypto').randomBytes(32).toString('hex')"` and copy the value into the file.

| Variable | Development value or meaning |
| --- | --- |
| `PORT` | `3000` |
| `CLIENT_ORIGIN` | `http://localhost:5173` |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/readinglist` |
| `JWT_SECRET` | Your random secret, at least 32 characters |
| `JWT_EXPIRES_IN` | `1h` by default |
| `SEED_PASSWORD` | Password for demo accounts, chosen locally |
| `ADMIN_EMAIL` | Email for the administrator managed by `seed-admin` |
| `ADMIN_PASSWORD` | Password for that administrator, chosen locally |

Keep real values in the ignored `.env` files. The committed `.env.example` files are templates.

```powershell
npm run dev
```

The API is at `http://localhost:3000/api`. Use `npm start` to run without watch mode.

### Demo accounts

From `server/`, run `npm run seed` if you want to reset the local demo database. This clears the books, authors, and users collections before creating the sample records.

| Demo email | Role | Seeded books |
| --- | --- | ---: |
| `reader1@example.com` | user | 3 |
| `reader2@example.com` | user | 5 |
| `admin@example.com` | admin | 0 |

All three accounts initially use `SEED_PASSWORD`. Run `npm run seed-admin` to create or update the account named in `ADMIN_EMAIL` with `ADMIN_PASSWORD`. This command leaves the books and authors collections intact.

### React client

In a separate terminal, start in the repository root:

```powershell
cd client
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Set `VITE_API_URL=http://localhost:3000/api` in `client/.env`. Then start Vite:

```powershell
npm run dev -- --port 5173 --strictPort
```

Open [http://localhost:5173](http://localhost:5173). Sign in with a demo account or register a new user from the sign-in screen.

## API routes

| Method and path | Access |
| --- | --- |
| `POST /api/auth/register`, `POST /api/auth/login` | Public |
| `GET /api/me` | Signed-in user |
| `GET /api/books`, `POST /api/books` | Signed-in user, with books scoped to that account |
| `GET`, `PUT`, `PATCH`, or `DELETE /api/books/:id` | Book owner |
| `GET /api/stats` | Signed-in user, counting only their own books |
| `GET /api/authors`, `GET /api/authors/:id`, `POST /api/authors` | Any signed-in user |
| `PATCH /api/authors/:id`, `DELETE /api/authors/:id` | Administrator |

Protected requests use an `Authorization: Bearer <token>` header. Creating a book sets its owner from the authenticated account. The unique index uses title, author, and owner, so readers can independently save the same book. Express keeps an unknown book and a book owned by another user indistinguishable with the same `404` response. Author deletion returns `409` if any user still has a book referencing that author.

## Middleware order

1. The logger runs first and records the method, URL, response status, and elapsed time when the response finishes.
2. CORS and JSON parsing run before authentication. CORS can answer preflight requests, and handlers can read parsed JSON bodies.
3. Registration and login are public. `GET /api/me` runs `requireAuth` on that route, while the books, statistics, and authors endpoints use prefix guards before their handlers.
4. `requireAuth` verifies an HS256 JWT and loads the current user. `requireRole` checks the database role on administrator routes. `validateId` checks route IDs before the database query runs.
5. The API fallback answers unknown paths. The final error middleware translates malformed JSON and database errors into JSON responses.

## File organization

| Path | Purpose |
| --- | --- |
| `compose.yaml` | Runs MongoDB in a container with persistent storage. |
| `server/server.js` | Starts the API and defines middleware, routes, and error handling. |
| `server/models/` | Stores User, Book, and Author schemas and the shared JSON transform. |
| `server/seed.js` and `server/seed-admin.js` | Load sample accounts and books, or create or update one admin. |
| `client/src/api/` | Wraps Fetch for authentication, books, statistics, and authors. |
| `client/src/auth/` | Restores login state and protects the books page. |
| `client/src/main.jsx` and `client/src/App.jsx` | Define the routes and render the Reading List. |
| `client/src/components/` | Contains the forms, filters, and author controls. |

## API request evidence

Recorded from the local Reading List API with `curl.exe --include`. Bearer token values are omitted.

### Registration with a requested admin role

The request included `role: "admin"`. The account was created with `role: "user"` and the JSON contained no password hash.

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 160
ETag: W/"a0-i750QRKbQ/Kazw7IRycR0XE0o/E"
Date: Mon, 07 Dec 2026 21:16:19 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"a11-bcad33ac@example.com","role":"user","createdAt":"2026-12-07T21:16:19.180Z","updatedAt":"2026-12-07T21:16:19.180Z","id":"6b172223e50cb1c0ebce251a"}
```

### Duplicate registration

I submitted the same account email a second time.

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 53
ETag: W/"35-7Kv0EvVbK1Ta6pWADBKs0Eysk/U"
Date: Mon, 07 Dec 2026 21:16:19 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"An account with that email already exists"}
```

### Login with a wrong password

The email belonged to an existing account.

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
Date: Mon, 07 Dec 2026 22:37:23 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### Login with an unknown email

This returned the same status, authentication header, and error message as the wrong password.

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
Date: Mon, 07 Dec 2026 22:37:24 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### Reader 1 statistics

This request returned the three books owned by Reader 1.

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 87
ETag: W/"57-g1oCZVtPP2pCg/B4FJcZsMIgh8Y"
Date: Tue, 08 Dec 2026 11:26:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":3,"read":2,"unread":1,"averageRating":4.5,"byGenre":{"fantasy":2,"fiction":1}}
```

### Reader 2 statistics

This request returned a different total and genre breakdown for Reader 2.

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 85
ETag: W/"55-sqeSzWomtjiHsB4Bw9XDE1Jo8+0"
Date: Tue, 08 Dec 2026 11:26:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":5,"read":1,"unread":4,"averageRating":4,"byGenre":{"fiction":1,"science":4}}
```

### Opening a book owned by another reader

I used Reader 2’s token on a book owned by Reader 1.

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Tue, 08 Dec 2026 11:26:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### Current user with a token

The account in the body is the account that owns the token.

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 155
ETag: W/"9b-+Tru/0MXDJmZTdM3HFg797Odk8g"
Date: Tue, 08 Dec 2026 11:27:33 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"reader1@example.com","role":"user","createdAt":"2026-12-07T23:30:32.781Z","updatedAt":"2026-12-07T23:30:32.781Z","id":"6b174198b9f87777c3a7dc31"}
```

### Current user without a token

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Tue, 08 Dec 2026 11:27:33 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### Reader attempts to delete an author

Reader 1 was signed in but lacked the admin role.

```http
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 21
ETag: W/"15-TLNzmZqKxaTuFdX/dVWWPBu44/c"
Date: Tue, 08 Dec 2026 11:27:33 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Forbidden"}
```

### Admin attempts to delete the same author

The admin passed the role check. The author still had a book, so the deletion was blocked by the reference check.

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 55
ETag: W/"37-D353Pe7P6Ls2vHxJ8x42via4/yc"
Date: Tue, 08 Dec 2026 11:27:34 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete an author who still has books"}
```

### Successful login

The issued token is redacted. The recorded Content-Length describes the original response.

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 366
ETag: W/"16e-VbZjSneCLYjj4rUgeyHkuNWpZVg"
Date: Tue, 08 Dec 2026 11:28:59 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"[redacted]","user":{"email":"reader1@example.com","role":"user","createdAt":"2026-12-07T23:30:32.781Z","updatedAt":"2026-12-07T23:30:32.781Z","id":"6b174198b9f87777c3a7dc31"}}
```

### Registration with a short password

The password in the request was three characters long.

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 79
ETag: W/"4f-kdZWvYHemKSYroxYoL4LEbrP/K8"
Date: Tue, 08 Dec 2026 11:28:59 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Password must have at least 8 characters and at most 72 UTF-8 bytes"}
```

### Normal registration

The request supplied an email and password. The returned account had role `user` and no password hash.

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 165
ETag: W/"a5-4NKU+r3KK5NZRFahKReYzs4lc8Y"
Date: Tue, 08 Dec 2026 11:28:59 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"evidence-9b6330ee@example.com","role":"user","createdAt":"2026-12-08T11:28:59.558Z","updatedAt":"2026-12-08T11:28:59.558Z","id":"6b17e9fb951b320005fd59b2"}
```

### Create a book with a different owner in the body

I signed in as Reader 1 and sent Reader 2’s ID (`6b174198b9f87777c3a7dc32`) as `owner`. The saved owner matched Reader 1 (`6b174198b9f87777c3a7dc31`).

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/books/6b17e9fb951b320005fd59b3
Content-Type: application/json; charset=utf-8
Content-Length: 314
ETag: W/"13a-FyYqMxT4VDUIrIrdiRb6+ni5994"
Date: Tue, 08 Dec 2026 11:28:59 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Owner evidence 9b6330ee","author":{"name":"J.R.R. Tolkien","id":"6b174198b9f87777c3a7dc34"},"owner":"6b174198b9f87777c3a7dc31","year":2020,"genre":"fiction","read":false,"rating":null,"tags":[],"createdAt":"2026-12-08T11:28:59.603Z","updatedAt":"2026-12-08T11:28:59.603Z","id":"6b17e9fb951b320005fd59b3"}
```

### Changed JWT signature

I changed one signature character on a test token and sent it to `/api/me`.

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Tue, 08 Dec 2026 11:32:36 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### Expired JWT

I started a separate local API on port `3011` with `JWT_EXPIRES_IN=1s`, signed in, waited two seconds, and requested `/api/me` with the issued token. The terminal excerpt I kept starts partway through the response headers.

```http
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Tue, 08 Dec 2026 11:59:34 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

## MongoDB evidence

I ran both queries in `mongosh` inside the Compose container against the `readinglist` database.

### User document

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

### Book document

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

## Browser preflight evidence

I opened the React app at `http://localhost:5173`, signed in, opened Chrome DevTools Network, and typed `pride` into the title filter. Network showed both the preflight and the fetch for the book search.

I selected the preflight row and read these fields from its Headers panel:

| Field | Observed value |
| --- | --- |
| Request URL | `http://localhost:3000/api/books?q=pride&order=asc&page=1&limit=5` |
| Request method | `OPTIONS` |
| Status | `204 No Content` |
| Response `Access-Control-Allow-Headers` | `authorization` |
| Response `Access-Control-Allow-Methods` | `GET,HEAD,PUT,PATCH,POST,DELETE` |

The server allowed the browser to send the Authorization header on the book search. The corresponding fetch showed `200` in the Network list.

## Reasoning questions

### 1. Middleware order

In Chrome, I observed the preflight receive `204 No Content` and the book search receive `200 OK`. If the auth guard ran before CORS, the browser’s preflight would reach the guard without a bearer token, get rejected, and the browser would report a CORS error before sending the book request. I recorded the working order; the reversed order was not recorded. [Express CORS middleware](https://expressjs.com/en/resources/middleware/cors/)

### 2. Password hashing

I used bcrypt because it salts each password hash and intentionally makes guesses expensive. Plain SHA-256 is fast, which makes it unsuitable on its own for password storage. Moving from cost 10 to cost 14 multiplies bcrypt’s work by 16, so it slows password guessing and increases the cost of serving a login; I did not record measured times for both costs. [Node bcrypt documentation](https://github.com/kelektiv/node.bcrypt.js)

### 3. JWT tampering

I changed a character in the signature of my own test token, sent it to `/api/me`, and received `401 Unauthorized`. Changing the role in the payload would also make the existing signature invalid because the signature covers the header and payload. `jwt.decode` parses a readable payload without verifying the signature, so it cannot establish a caller’s identity or role. [jsonwebtoken documentation](https://github.com/auth0/node-jsonwebtoken)

### 4. Status codes

Without a token, `GET /api/me` returns `401` because credentials are missing. The route exists and there is no authenticated user whose permissions could be checked. A signed-in reader deleting an author gets `403` because the account is known, the request reached the route, and the account lacks the admin role. Reading another user’s book returns `404` so the response reveals as much as a missing book does; the caller is already signed in, and a separate forbidden response would confirm the book exists. [RFC 9110 status codes](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5)

### 5. Login messages

My requests with a wrong password and with an unknown email returned the same `401`, the same `WWW-Authenticate: Bearer` header, and the same `Invalid email or password` message. I used a precomputed bcrypt hash at the same cost for missing users to keep the main bcrypt work similar. Database timing and server load can still vary, and I did not record a repeated timing comparison.

### 6. Logout

Logging out clears the client session and removes the token from future requests made by that browser tab. The API does not receive a revocation instruction, so a saved token is expected to keep working until it expires, provided its user still exists. I did not record an old-token request after browser logout. Immediate revocation would need server-side state, such as a token denylist checked during authentication. [OWASP REST Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)

### 7. Token storage

The client stores the token and user object under `reading-list-session` in `localStorage`. JavaScript injected into the app’s origin by cross-site scripting could read the token. An HttpOnly cookie would block JavaScript from reading the token directly, but the browser could send the cookie automatically, so requests that change data would also need protection against cross-site request forgery. [MDN session management](https://developer.mozilla.org/en-US/docs/Web/Security/Authentication/Session_management)

## Self-study notes

- **bcrypt’s input limit.** I check both character count and UTF-8 byte count. bcrypt only uses the first 72 bytes, so the API rejects a registration password that exceeds that byte limit instead of silently shortening it. [bcrypt documentation](https://github.com/kelektiv/node.bcrypt.js)
- **Dummy comparison.** When an email is missing, login still performs `bcrypt.compare` against a hash created at cost 12. The same error response is used for a missing email and an incorrect password.
- **JWT configuration.** I generate a random secret with Node’s `randomBytes(32)` and keep the value in the server environment. Verification restricts the algorithm to HS256. The library distinguishes expiry with `TokenExpiredError` and invalid tokens with `JsonWebTokenError`, while the client sees a generic authentication error. [Node crypto](https://nodejs.org/api/crypto.html#cryptorandombytessize-callback) · [jsonwebtoken verification](https://github.com/auth0/node-jsonwebtoken#jwtverifytoken-secretorpublickey-options-callback)
- **Bearer challenge.** A `401` response includes `WWW-Authenticate: Bearer` so the client can tell which credential the API expects. [RFC 9110 section 15.5.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.2)
- **Expiry and refresh tokens.** I issued a one-second token on a temporary local API and waited two seconds before requesting `/api/me`. A refresh token would let the client obtain another access token from an authorization service when the current access token expires. This app uses a new sign-in when the session expires. [RFC 6749 section 1.5](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.5)

## Challenges I ran into

- **PowerShell folder and file names.** Running `npm run seed` from the repository root made npm look for a package file that lives in `server/`. I also had to use the same capitalization for the `User.js` file and the import.
- **MongoDB and local environment.** The API could not connect until the Compose database was running. When seeding failed, I checked how Node loaded `server/.env` without printing the password.
- **Testing token expiry.** My first check produced a token with the normal 3,600-second lifetime. I isolated the test on a temporary server with a one-second lifetime so the login and verification requests used the same process.

## Implementation references

- [Express middleware](https://expressjs.com/guide/using-middleware/) and [Express CORS](https://expressjs.com/en/resources/middleware/cors/)
- [Node.js environment file option](https://nodejs.org/api/cli.html#--env-filefile)
- [bcrypt documentation](https://github.com/kelektiv/node.bcrypt.js)
- [jsonwebtoken documentation](https://github.com/auth0/node-jsonwebtoken)
- [Mongoose index behavior](https://mongoosejs.com/docs/production/indexes.html)
