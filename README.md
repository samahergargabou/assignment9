# Reading List — Assignment 9

A full-stack reading list built with React and Express. The app lets users search, filter, sort, add, edit, rate, and delete books. It also displays statistics that refresh after successful changes. The server starts with six seed books and keeps changes in memory while it runs.

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React function components and Hooks, Vite, JavaScript, and CSS |
| Backend | Node.js, Express 5, ES modules, and the `cors` package |
| Client requests | Fetch API with JSON request and response bodies |
| Storage | An in-memory JavaScript array on the server |
| Testing | `curl.exe --include` and Chrome DevTools |
| Version control | Git and GitHub |

## How to run

Use the current Node.js LTS release and npm. Open two PowerShell terminals in the project root.

### Server

In the first terminal:

```powershell
cd server
npm ci
npm run dev
```

The API runs at `http://localhost:3000` by default. Open `http://localhost:3000/api/books` to check that the server returns the seed books. `npm run dev` uses Node watch mode. `npm start` runs the server without watch mode.

### Client

In the second terminal:

```powershell
cd client
npm ci
Copy-Item .env.example .env
npm run dev -- --port 5173 --strictPort
```

Open `http://localhost:5173`. Keep both terminals running while using the app.

### Environment variables

| Variable | Where to set it | Local value |
| --- | --- | --- |
| `PORT` | Server process environment | Defaults to `3000` |
| `CLIENT_ORIGIN` | Server process environment | Defaults to `http://localhost:5173` |
| `VITE_API_URL` | `client/.env` | `http://localhost:3000/api` |

Express sends CORS headers for the configured client origin. The React app calls Express directly. Git tracks `client/.env.example` as a setup template and ignores the local `.env` file and `node_modules` folders.

## File organization

| File | Purpose |
| --- | --- |
| `server/server.js` | Configures Express and CORS, registers API routes, and handles errors |
| `server/booksStore.js` | Holds the seed books and handles searching, updates, deletion, and statistics |
| `server/validate.js` | Validates book bodies and list query parameters |
| `client/src/api/books.js` | Builds requests, calls `fetch`, and handles responses |
| `client/src/components/BookFilters.jsx` | Displays search, genre, read status, and sorting controls |
| `client/src/components/BookForm.jsx` | Displays the form for adding and editing books |
| `client/src/App.jsx` | Manages the list, requests, forms, actions, and statistics |
| `client/.env.example` | Documents the API URL expected by the frontend |

`GET /api/crash` is an intentional test route. It throws inside an async handler to demonstrate the error middleware. The server logs the error and returns a generic `500` JSON response.

## API testing with curl

I captured the responses below with `curl.exe --include`. The server assigned ID `7` to the temporary book used in the create, update, and delete tests.

### 1. Filtered and sorted list — `GET /api/books?genre=fantasy&sort=title`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 239
ETag: W/"ef-gIGxLt8YNFUoXFaDNPcXq89P+iw"
Date: Tue, 24 Nov 2026 23:08:50 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"id":5,"title":"The Fellowship of the Ring","author":"J.R.R. Tolkien","year":1954,"genre":"fantasy","read":false,"rating":null},{"id":1,"title":"The Hobbit","author":"J.R.R. Tolkien","year":1937,"genre":"fantasy","read":true,"rating":5}]
```

### 2. Get one book — `GET /api/books/1`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 108
ETag: W/"6c-wksYbf6e3ZJvQpjSjKuybvZ7BPQ"
Date: Tue, 24 Nov 2026 23:08:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"The Hobbit","author":"J.R.R. Tolkien","year":1937,"genre":"fantasy","read":true,"rating":5}
```

### 3. Repeated query parameter — `GET /api/books?genre=fantasy&genre=history`

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 59
ETag: W/"3b-+Pyzvh5O/cfvrJPVG80NrWCNuKM"
Date: Tue, 24 Nov 2026 23:08:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Query parameter \"genre\" must appear only once"}
```

### 4. Missing book — `GET /api/books/99999`

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 36
ETag: W/"24-zraPAv3NSpTtIyOIkwN9QkwMm6A"
Date: Tue, 24 Nov 2026 23:08:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book 99999 was not found"}
```

### 5. Invalid book data — `POST /api/books` with `{"title":""}`

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 50
ETag: W/"32-GzFt3KqiWNgCPrfRtJJfBXg4gcc"
Date: Tue, 24 Nov 2026 23:08:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Title must contain 1 to 100 characters"}
```

### 6. Statistics before creating a book — `GET /api/stats`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 99
ETag: W/"63-ddgoMfNkXma1K0ihO7yyoPZb700"
Date: Tue, 24 Nov 2026 23:08:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":6,"read":4,"unread":2,"averageRating":4.5,"byGenre":{"fantasy":2,"fiction":2,"science":2}}
```

### 7. Create a book — `POST /api/books`

Request body:

```json
{"title":"README Test 5358a65a","author":"Test Author","year":2020,"genre":"fiction"}
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Location: /api/books/7
Content-Type: application/json; charset=utf-8
Content-Length: 119
ETag: W/"77-hVRJcRFyBqhEyKSFWncUx3NSy2I"
Date: Tue, 24 Nov 2026 23:08:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":7,"title":"README Test 5358a65a","author":"Test Author","year":2020,"genre":"fiction","read":false,"rating":null}
```

### 8. Duplicate book — `POST /api/books` with the same body

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 60
ETag: W/"3c-ngMExS0VOaVrNTQrmrqEn4G1raI"
Date: Tue, 24 Nov 2026 23:08:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book with that title and author already exists"}
```

### 9. Statistics after creating a book — `GET /api/stats`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 99
ETag: W/"63-K4kWSlPPtwMHgxLjHpmxNkkBkZY"
Date: Tue, 24 Nov 2026 23:08:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":7,"read":4,"unread":3,"averageRating":4.5,"byGenre":{"fantasy":2,"fiction":3,"science":2}}
```

The total increased from six to seven. The new book was unread and unrated, so the unread count increased and the average rating stayed at `4.5`.

### 10. Replace the full book — `PUT /api/books/7`

Request body:

```json
{"title":"README Test 5358a65a","author":"Test Author","year":2021,"genre":"fiction","read":true,"rating":4}
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 115
ETag: W/"73-sXeLlLbfP89hErcuLgtk8Js/9AQ"
Date: Tue, 24 Nov 2026 23:08:52 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":7,"title":"README Test 5358a65a","author":"Test Author","year":2021,"genre":"fiction","read":true,"rating":4}
```

### 11. Change only the rating — `PATCH /api/books/7` with `{"rating":5}`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 115
ETag: W/"73-4WI1sOi0IcSE9u+nK4c3PBcuMwQ"
Date: Tue, 24 Nov 2026 23:08:52 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":7,"title":"README Test 5358a65a","author":"Test Author","year":2021,"genre":"fiction","read":true,"rating":5}
```

### 12. Delete the temporary book — `DELETE /api/books/7`

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Date: Tue, 24 Nov 2026 23:08:52 GMT
Connection: keep-alive
Keep-Alive: timeout=5

```

### 13. Delete the same book again — `DELETE /api/books/7`

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 32
ETag: W/"20-kBQyBDWT45qiqEwH3hzDk9NxRA4"
Date: Tue, 24 Nov 2026 23:08:52 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book 7 was not found"}
```

## Browser CORS preflight

In Chrome DevTools → Network, I selected the `preflight` request for `http://localhost:3000/api/books/1`. The browser sent `OPTIONS` before the `PATCH` request, and Express returned `204 No Content`.

The response included these headers:

- `Access-Control-Allow-Origin: http://localhost:5173`
- `Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE`
- `Access-Control-Allow-Headers: content-type`

The browser used these headers to check that the React app on port `5173` could send a JSON `PATCH` to Express on port `3000`. The `PATCH` then returned `200 OK`.

## Reasoning questions

The results for questions 2, 3, and 5 come from experiments run against a local reproduction of the relevant Express routes.

### 1. Why is `id` a route parameter while `genre` and `sort` are query parameters?

The ID identifies one specific book, so it belongs in the resource path, for example `/api/books/7`. Genre and sort change how the collection is displayed, so they go in the query string. If I used `/api/books?id=7`, the request would reach the collection handler and I would have to add logic there to look up the book.

### 2. What happened when `express.json()` was moved below the routes?

When `express.json()` was registered after the routes, the POST handler logged `req.body` as `undefined`. The same valid JSON request that normally returned `201 Created` now returned `400 Bad Request` with `Send a JSON object with the book details`. The handler ran before the JSON parser could populate `req.body`.

### 3. What happened when the early `404` lost its `return`?

After removing `return`, curl still received `404 Not Found` with `Book 99999 was not found`. A terminal log confirmed that the handler continued to `res.json(book)` even though the headers had already been sent and `book` was `undefined`. Express logged no error in this run, but the handler still reached a second response call. The early `return` stops that fall-through.

### 4. When would I use `PUT` or `PATCH`?

I use `PUT` when someone submits the full Edit Book form. In my curl test, it replaced book `7`’s details, including the year and read status. I use `PATCH` for a quick action like changing the rating. The test sent only `{"rating":5}`, and the rest of the book stayed the same.

### 5. What happened with the wrong `CLIENT_ORIGIN`?

With `CLIENT_ORIGIN` set to `http://localhost:5174`, Chromium reported a CORS error because the page was on `http://localhost:5173` and the origins did not match. Express logged the `GET` request, but the browser’s Fetch call reported `Failed to fetch`. For `PATCH`, Express logged only the `OPTIONS` preflight because the browser stopped there. Curl still returned `200 OK` with JSON because it does not enforce browser CORS rules.

### 6. Why validate again on the server?

The React form gives feedback, but anyone can send an HTTP request directly with a tool like curl. The server has to enforce the book rules regardless of where a request came from. The invalid-body and duplicate-book tests show the server applying those rules on its own.

### 7. What happened when the server restarted?

After a server restart during development, the list went back to the six seed books. A copy of *1984* that I had added earlier was no longer available. The changes were stored in the running Node.js process, so keeping them across restarts would require persistent storage such as a database.

## Self-study notes

- **`URLSearchParams`.** I used it in the API module to encode search and filter values. Characters such as spaces and `&` can appear in a search without changing the structure of the query. [MDN documentation](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/toString)
- **`localeCompare()`.** I used it to order titles and authors alphabetically. For fields such as year, I compare the values numerically. [MDN documentation](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/localeCompare)
- **Vite environment variables.** The client reads its API URL through `import.meta.env.VITE_API_URL`. The `VITE_` prefix tells Vite to expose that variable to client code. [Vite documentation](https://vite.dev/guide/env-and-mode)
- **Empty `204` responses.** My delete route uses `res.status(204).end()` to finish the response with an empty body. The Fetch wrapper checks for `204` before calling `response.json()`. [Express 5 documentation](https://expressjs.com/en/5x/guide/routing/)
- **Canceling Fetch requests.** I pass an `AbortController` signal to `fetch` and abort it in the React effect cleanup. Fetch can reject with `AbortError`, so my effect checks `signal.aborted` before updating state or displaying an error. That prevents a stale search response from overwriting a newer result. [MDN documentation](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#canceling_a_request)

## Challenges

- **Frontend configuration.** I initially had a misnamed `.env.example` file and an old Vite process still using port `5173`. Fixing the filename and running one Vite instance got the client working on the expected origin.
- **Express route order.** The edit and quick-action requests returned `Not found` while the routes were missing or placed after the fallback. I registered each API route before the fallback and kept a single `POST` route that sends the required `Location` header.
- **Partial updates.** A `PATCH` request may send only one field. I fixed the update logic by merging those changes into the existing book before validation. When marking a rated book unread, the client sends `read: false` and `rating: null` together so the resulting book is valid.