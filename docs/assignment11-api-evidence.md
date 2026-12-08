# Assignment 11 API evidence

Recorded from the local Reading List API with `curl.exe --include`. Bearer token values are omitted.

## Registration with a requested admin role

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

## Duplicate registration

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

## Login with a wrong password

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

## Login with an unknown email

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

## Reader 1 statistics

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

## Reader 2 statistics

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

## Opening a book owned by another reader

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

## Current user with a token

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

## Current user without a token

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

## Reader attempts to delete an author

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

## Admin attempts to delete the same author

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

## Successful login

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

## Registration with a short password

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

## Normal registration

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

## Create a book with a different owner in the body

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

## Changed JWT signature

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

## Expired JWT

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
