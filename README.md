# Reading List · Assignment 11

A multi-user reading list built with Node.js 26 LTS, Express 5, Mongoose 9, MongoDB 8, React and Vite. Each account manages its own books and sees its own statistics. Authors are shared, with administrator permissions for changing or deleting them.

## Run locally

From the repository root, start the MongoDB 8 service. Compose binds MongoDB to loopback on port 27017 and keeps its data in a named volume.

```powershell
docker compose up -d mongo
```

Open a server terminal at the repository root. Generate a secret, then paste the output in place of the `JWT_SECRET` placeholder in `server/.env`.

```powershell
cd server
Copy-Item .env.example .env
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('hex'))"
npm ci
npm run dev
```

The API runs at `http://localhost:3000/api` by default. Use `npm start` to run it without watch mode. On Windows, if PowerShell blocks `npm.ps1`, use `npm.cmd` in these commands.

In a second terminal at the repository root, start the client. Open `http://localhost:5173`. Use `npm run build` from `client/` to generate the production files.

```powershell
cd client
Copy-Item .env.example .env
npm ci
npm run dev
```

| Variable | File | Value or purpose |
| --- | --- | --- |
| `PORT` | `server/.env` | `3000` by default |
| `CLIENT_ORIGIN` | `server/.env` | `http://localhost:5173` by default. Match the browser's scheme, hostname and port. |
| `MONGODB_URI` | `server/.env` | `mongodb://127.0.0.1:27017/readinglist` by default |
| `JWT_SECRET` | `server/.env` | Set to a random secret of at least 32 characters. |
| `JWT_EXPIRES_IN` | `server/.env` | `1h` by default. Accepts positive seconds as an integer or an explicit unit such as `15m`. |
| `SEED_PASSWORD` | `server/.env` | Password for the three demonstration accounts |
| `ADMIN_EMAIL` | `server/.env` | Account email for `npm run seed-admin` |
| `ADMIN_PASSWORD` | `server/.env` | Password for `npm run seed-admin` |
| `VITE_API_URL` | `client/.env` | Server origin such as `http://localhost:3000`. The client supplies the `/api` path. |

### Seed accounts

From `server/`, set `SEED_PASSWORD` in `.env` and run `npm run seed` when you intend to reset the data. This command clears books, authors and users, then creates five authors and eight books split 5–3 between `reader1@example.test` and `reader2@example.test`. It also creates `admin@example.test`. All three initially use `SEED_PASSWORD`.

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then run `npm run seed-admin` from `server/` to create or update that one account as an administrator. Running it again for the same email updates the hash and preserves that account's ID and book references.

### Existing Assignment 10 data

At startup the server builds the compound unique index on `owner`, `title` and `author` before removing the former unique index on `title` and `author`, if present. Existing books without an owner remain in the database. Assign their `owner` manually to the appropriate user's ObjectId if you want those records to appear in a reading list. Assignment 10 did not store the information needed to infer their owner.

## File organization and middleware

- `server/models/` defines authors, books and users and shares a JSON transform. It exposes a string `id` and removes `_id`, `__v` and `passwordHash`. The hash is also excluded from default queries.
- `server/routes/` exports functions that register handlers directly on the Express app. Book queries match the signed-in owner and author references are populated with the name. An author deletion checks references across all accounts because the author is shared.
- `server/book-query.js` handles title, genre, read status, author and tag filters, sorting and pagination. `X-Total-Count` holds the filtered count before pagination.
- `client/src/api/` owns all Fetch calls. `AuthContext.jsx` and `session.js` manage the token and user. `ProtectedRoute.jsx` gates the workspace and returns visitors to the path they requested.
- `client/src/pages/` and `client/src/components/` contain the forms, filters and results. The interface refreshes after the server confirms a change.

Express runs these in order.

1. **Request logger** records method, URL path, status and duration when the response finishes.
2. **CORS** responds to preflights before authentication runs and exposes `X-Total-Count` and `Location` to the client.
3. **`express.json()`** parses JSON before route handlers read the body.
4. **Public auth routes** accept registration and login without a token.
5. **`requireAuth`** protects the `/api/books`, `/api/authors`, `/api/stats` and `/api/me` prefixes and loads the current user before protected handlers run.
6. **`validateId`, role and body checks** run where required. All `:id` routes reject malformed IDs before querying. Author edits and deletes check the current user's role.
7. **API 404 and error handler** return JSON for unknown paths, malformed JSON, validation errors and unexpected failures.

## Testing evidence

Verified with Express on ports 3021–3023, Vite on port 5121, MongoDB 8.0.18 on port 27111, mongosh 2.6.0 and Chrome. Assertions passed for **64 curl requests**, including owner isolation across all book methods, per-owner uniqueness, filters, pagination, statistics, malformed JSON and administrator permissions. Both seed runs and the administrator setup completed successfully. Additional isolated middleware tests confirmed that missing users and a wrong signing algorithm yield `401`, a simulated database lookup failure yields `500`, and an invalid secret or missing administrator password makes the corresponding command exit with code 1.

Chrome also verified protected page return, session restore, logout, registration and server errors, role-dependent buttons, book and author changes and an expired-token redirect. The mobile workspace fit a 375 px viewport. The Vite build completed with dependency-level `use client` bundler notices from React Router. Docker was unavailable on this machine. The application was tested against the standalone MongoDB process, so Compose startup and container execution remain unverified.

### Recorded `curl --include` responses

JWT values are redacted. The captured headers are kept as received. For the owner-input test, the submitted `owner` was the second reader's ID. Compare the returned `owner` with the first reader's ID from `GET /api/me`.

**Register a normal user** · `POST /api/auth/register`

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 177
ETag: W/"b1-rC/LWeolad1Bep7WNTTTvqs6if4"
Date: Mon, 07 Dec 2026 19:53:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"evidence-1796673200410316200@example.test","role":"user","createdAt":"2026-12-07T19:53:20.793Z","updatedAt":"2026-12-07T19:53:20.793Z","id":"6b170eb05bc8a8b772f54def"}
```

**Registration ignores a supplied admin role** · `POST /api/auth/register`

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 173
ETag: W/"ad-nvsBC76KPCEYSJu5VLT8NzRLfHY"
Date: Mon, 07 Dec 2026 19:53:21 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"role-1796673200410316200@example.test","role":"user","createdAt":"2026-12-07T19:53:21.128Z","updatedAt":"2026-12-07T19:53:21.128Z","id":"6b170eb15bc8a8b772f54df0"}
```

**Duplicate email rejected by MongoDB** · `POST /api/auth/register`

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 53
ETag: W/"35-NOQPYJ3cv7c3StACFp1g1xDrMhw"
Date: Mon, 07 Dec 2026 19:53:21 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"An account with this email already exists"}
```

**Invalid email** · `POST /api/auth/register`

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 39
ETag: W/"27-7wBqbEJA8Gs1lohhZDpHVb4Lplw"
Date: Mon, 07 Dec 2026 19:53:21 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Enter a valid email address"}
```

**Over 72 UTF-8 bytes** · `POST /api/auth/register`

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 77
ETag: W/"4d-/KHgveTYAH0gjrM+iHvc8cakt4U"
Date: Mon, 07 Dec 2026 19:53:21 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Password must be at least 8 characters and at most 72 UTF-8 bytes"}
```

**Login accepts uppercase email** · `POST /api/auth/login`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 367
ETag: W/"16f-muAsmGoaxH8Ijho6JI2dP6Q4/yQ"
Date: Mon, 07 Dec 2026 19:53:21 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"[redacted]","user":{"email":"reader1@example.test","role":"user","createdAt":"2026-12-07T19:50:14.915Z","updatedAt":"2026-12-07T19:50:14.915Z","id":"6b170df6855e1d84daa09f12"}}
```

**Wrong password** · `POST /api/auth/login`

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 24
ETag: W/"18-XPDV80vbMk4yY1/PADG4jYM4rSI"
Date: Mon, 07 Dec 2026 19:53:23 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Unauthorized"}
```

**Unknown email** · `POST /api/auth/login`

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 24
ETag: W/"18-XPDV80vbMk4yY1/PADG4jYM4rSI"
Date: Mon, 07 Dec 2026 19:53:23 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Unauthorized"}
```

**Get authenticated user** · `GET /api/me`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 156
ETag: W/"9c-glNHikbCz1q2EOcniPcBlST5qdQ"
Date: Mon, 07 Dec 2026 19:53:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"reader1@example.test","role":"user","createdAt":"2026-12-07T19:50:14.915Z","updatedAt":"2026-12-07T19:50:14.915Z","id":"6b170df6855e1d84daa09f12"}
```

**Missing token** · `GET /api/me`

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 24
ETag: W/"18-XPDV80vbMk4yY1/PADG4jYM4rSI"
Date: Mon, 07 Dec 2026 19:53:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Unauthorized"}
```

**Tampered role with original signature** · `GET /api/me`

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 24
ETag: W/"18-XPDV80vbMk4yY1/PADG4jYM4rSI"
Date: Mon, 07 Dec 2026 19:53:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Unauthorized"}
```

**Expired one-second token** · `GET /api/me`

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 24
ETag: W/"18-XPDV80vbMk4yY1/PADG4jYM4rSI"
Date: Mon, 07 Dec 2026 19:53:28 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Unauthorized"}
```

**Statistics for the first reader** · `GET /api/stats`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 99
ETag: W/"63-s5tPj6uFDhuSv0wh/u3rd2HUcnI"
Date: Mon, 07 Dec 2026 19:53:28 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":5,"read":4,"unread":1,"averageRating":4.5,"byGenre":{"fantasy":2,"science":2,"history":1}}
```

**Statistics for the second reader** · `GET /api/stats`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 85
ETag: W/"55-ke6seA6Q2AcpBjVlE99nIVsKvg8"
Date: Mon, 07 Dec 2026 19:53:28 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":3,"read":1,"unread":2,"averageRating":5,"byGenre":{"fantasy":1,"fiction":2}}
```

**Book owned by another reader** · `GET /api/books/6b170df6855e1d84daa09f1a`

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 07 Dec 2026 19:53:28 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

**Create a book while supplying the other user as owner** · `POST /api/books`

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b170eb95bc8a8b772f54df2
Content-Type: application/json; charset=utf-8
Content-Length: 343
ETag: W/"157-ayg/aDt9HiMU1WjtqwuD9IpLZgo"
Date: Mon, 07 Dec 2026 19:53:29 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"owner":"6b170df6855e1d84daa09f12","genre":"science","read":true,"rating":4,"tags":["evidence","regression"],"title":"Evidence [1796673200410316200]","author":{"name":"Ursula K. Le Guin","id":"6b170df6855e1d84daa09f15"},"year":2024,"createdAt":"2026-12-07T19:53:29.010Z","updatedAt":"2026-12-07T19:53:29.010Z","id":"6b170eb95bc8a8b772f54df2"}
```

**Normal reader cannot delete authors** · `DELETE /api/authors/6b170df6855e1d84daa09f15`

```http
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 54
ETag: W/"36-+9EGsCzc/vO18kiLwdWQi+PU+xY"
Date: Mon, 07 Dec 2026 19:53:29 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"You do not have permission for this action"}
```

**Referenced author remains protected from an admin delete** · `DELETE /api/authors/6b170df6855e1d84daa09f15`

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 52
ETag: W/"34-wFkiFMxrDyZaGPNz+JYMpMzqPLQ"
Date: Mon, 07 Dec 2026 19:53:29 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete author who still has books"}
```

**Administrator deletes unreferenced author** · `DELETE /api/authors/6b170eb95bc8a8b772f54df5`

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Date: Mon, 07 Dec 2026 19:53:29 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

**Use the old token after browser logout** · `GET /api/me`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5121
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 156
ETag: W/"9c-glNHikbCz1q2EOcniPcBlST5qdQ"
Date: Mon, 07 Dec 2026 19:57:19 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"reader1@example.test","role":"user","createdAt":"2026-12-07T19:50:14.915Z","updatedAt":"2026-12-07T19:50:14.915Z","id":"6b170df6855e1d84daa09f12"}
```

### MongoDB shell

These are actual `mongosh` results from the temporary standalone MongoDB instance. To repeat these commands in the intended Compose environment, run `docker compose exec mongo mongosh readinglist` and enter each query. Only the hash value has been partially redacted, with the bcrypt version and cost retained.

```text
db.users.findOne()
{
  _id: ObjectId('6b170df6855e1d84daa09f12'),
  email: 'reader1@example.test',
  passwordHash: '$2b$12$[redacted]',
  role: 'user',
  __v: 0,
  createdAt: ISODate('2026-12-07T19:50:14.915Z'),
  updatedAt: ISODate('2026-12-07T19:50:14.915Z')
}
```

The user document stores the normalized email, role, timestamps and salted bcrypt hash. There is no plaintext password field.

```text
db.books.findOne()
{
  _id: ObjectId('6b170df6855e1d84daa09f1a'),
  title: 'The Left Hand of Darkness',
  author: ObjectId('6b170df6855e1d84daa09f15'),
  owner: ObjectId('6b170df6855e1d84daa09f12'),
  year: 1969,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: [ 'classic', 'hainish', 'award-winner' ],
  __v: 0,
  createdAt: ISODate('2026-12-07T19:50:14.952Z'),
  updatedAt: ISODate('2026-12-07T19:50:14.952Z')
}
```

The `author` and `owner` fields contain ObjectIds referencing the author and user collections. The title, year, genre, read status, rating and tags are stored on the book itself.

### Browser preflight

Chrome's Network data showed an `OPTIONS` request to `/api/books?sort=createdAt&order=asc&page=1&limit=5` before the authenticated GET. The OPTIONS request declared the intended `authorization` header. The bearer token was sent with the GET.

```text
OPTIONS request
Origin: http://localhost:5121
Access-Control-Request-Method: GET
Access-Control-Request-Headers: authorization

204 response
Access-Control-Allow-Origin: http://localhost:5121
Access-Control-Allow-Headers: authorization
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Expose-Headers: X-Total-Count,Location
```

## Reasoning questions

1. **Order.** I moved CORS below `requireAuth` in a temporary copy and used Chrome to make an authenticated request to `GET /api/me`. The `OPTIONS` request failed first with `401` because a preflight declares the authorization header without sending the token. Chrome reported that the preflight response lacked `Access-Control-Allow-Origin` and blocked the GET.
2. **Hashing.** bcrypt uses a salt and is designed to make each password guess costly. SHA-256 by itself is fast to compute, so it lets someone with a database copy try many more guesses per second. Three hashes at cost 10 took 77, 77, 76 ms and three at cost 14 took 1301, 1226, 1221 ms. The higher cost was about 16 times slower, which slows guessing and also makes our login route's bcrypt comparison take longer.
3. **Tampering.** I changed a normal token's role claim to `admin`, kept the signature, and received `401` from `GET /api/me`. Altering the signed payload invalidates the signature. `jwt.decode` would still read the altered role because decoding just parses the payload, so decisions use `jwt.verify` and the user's current database role.
4. **Status codes.** A missing token on `GET /api/me` gets `401` because the caller has not authenticated, so there is no authenticated role to forbid with `403` and the endpoint itself exists. A normal user deleting an author gets `403` because the account is authenticated but lacks a required role, and the restriction concerns permission even when the author exists. A book in somebody else's reading list gets `404` because it is outside the caller's visible records, while `401` would reject valid credentials and `403` could reveal the other reader's book exists.
5. **Login messages.** The wrong password and unknown email returned the same status, Bearer challenge and JSON message. Five wrong-password requests took 308.38, 306.58, 301.36, 312.14, 309.24 ms, compared with 310.83, 306.78, 304.41, 302.58, 318.65 ms for unknown emails. The medians were 308.38 and 306.78 ms, respectively. Each path runs one bcrypt comparison, but lookup and database cache differences could still show up in a much larger set of measurements.
6. **Logout.** After I clicked Log out, the browser cleared the saved session and redirected to login. I sent the old token with curl and `GET /api/me` returned `200` before the token expired. Immediate server-side logout would need a revocation list or another server-side check, such as a version or active-session record tied to the token.
7. **Token storage.** The token and user are stored in `localStorage` to restore the session after reload. A cross-site scripting vulnerability could let injected JavaScript read the token. An `HttpOnly` cookie would hide the token value from JavaScript, but automatically attached cookies introduce cross-site request forgery considerations, including `SameSite` settings and possibly a CSRF token.

## Self-study

- bcrypt uses only the first 72 bytes of its input. `Buffer.byteLength(password, 'utf8')` measures that limit even for multi-byte characters. Registration rejects longer passwords and login rejects them after a dummy comparison, so a valid password plus extra bytes cannot authenticate. [bcrypt documentation](https://github.com/kelektiv/node.bcrypt.js#security-issues-and-concerns)
- The unknown-email path compares with a dummy cost-12 hash generated at startup. This adds bcrypt work comparable to a wrong password for a real user. The measured results above show how close those paths were on this run. [bcrypt comparison and cost](https://github.com/kelektiv/node.bcrypt.js#usage)
- Node's `randomBytes(32)` generates 32 cryptographically strong random bytes. Encoding the result as hexadecimal makes a textual 64-character secret suitable for a local `.env` file. [Node crypto documentation](https://nodejs.org/api/crypto.html#cryptorandombytessize-callback)
- `jwt.verify` checks the signature and expiry, and the `algorithms` option restricts verification to HS256. An expired token raises `TokenExpiredError`, one of the JWT errors mapped to the same generic `401` as an invalid signature. For the expiry experiment, a second API process used `JWT_EXPIRES_IN=1s`. I waited at least 1.25 seconds after login and used its token. For the tampering experiment, I re-encoded the changed payload and left the original signature in place. [jsonwebtoken verification and errors](https://github.com/auth0/node-jsonwebtoken#jwtverifytoken-secretorpublickey-options-callback)
- A `401` response sends a `WWW-Authenticate` challenge to tell the client which authentication scheme can be used. The protected routes and failed login attempts challenge with `Bearer`. [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110#section-15.5.2)
- A refresh token can be exchanged for a new short-lived access token. Refresh tokens typically need tighter storage and a revocation strategy because they can last longer. This project issues one expiring access token per login. [OAuth refresh tokens](https://www.rfc-editor.org/rfc/rfc6749#section-1.5)

## Challenges

- The source files were placed inside repeated server and client directories. Restoring the layout exposed a schema bug where the numeric `max` option received a function. Custom year validators now calculate the current year when validation runs.
- Moving book uniqueness from a global rule to per-owner uniqueness required creating the new index and removing the legacy unique index. Updates load a full document so changing read status still validates the existing rating.
- A page reload has to make the saved token available before the first protected request. The session module loads it from storage before the client renders, and the context then refreshes the user with `GET /api/me`.
- The local commits use the actual times recorded during implementation. The brief's separate requirement for progress spread over time remains subject to the instructor's evaluation.
