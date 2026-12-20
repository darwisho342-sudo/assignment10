# Reading List with MongoDB

An Express 5 API and React client for managing books and their authors. MongoDB stores the data across server restarts.

## Local setup

Install Node.js LTS, npm and Docker Compose. From the repository root, start MongoDB.

```sh
docker compose up -d
```

In a server terminal, install dependencies and copy the environment example.

```sh
cd server
npm ci
cp .env.example .env
npm run seed
npm start
```

The seed command clears the books and authors collections before inserting sample data. Run it only against a database whose contents can be replaced. Use `npm run dev` for automatic server restarts.

In a second terminal, start the client.

```sh
cd client
npm ci
cp .env.example .env
npm run dev
```

Open http://localhost:5173. The API defaults to http://localhost:3000. The server reads `PORT` and `MONGODB_URI` from its environment. The client reads `VITE_API_URL`. Run `npm run build` in `client` to build the client.

## Files

- `compose.yaml` defines MongoDB and its data volume.
- `server/models/` contains the author and book schemas and JSON transform.
- `server/routes/` contains the author, book and statistics routes.
- `server/utils/` contains request-body and database-error helpers.
- `server/seed.js` inserts sample authors and books.
- `client/src/api/` contains the shared request helper and resource functions.
- `client/src/components/` contains the forms, filters, list and statistics panel.
- `client/src/App.jsx` manages requests, pagination and confirmed changes.

The book list uses a compound unique index on title and author with case-insensitive title comparison. List requests return an array and an `X-Total-Count` header for the matching filter before pagination.

## Verification environment

Docker was unavailable in this environment. The HTTP and shell evidence below was collected using an isolated local MongoDB 8 instance and `mongosh`. The Compose-specific persistence experiment remains unverified.

## HTTP evidence

Captured against an isolated local MongoDB 8 instance.

```text
$ curl --include --max-time 10 -X GET http://localhost:51286/api/stats
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-C0lwYt/qr0Q4mlZoXtajhayhWF8"
Date: Sun, 20 Dec 2026 19:05:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":5,"unread":3,"averageRating":4.6,"byGenre":{"history":1,"fantasy":3,"fiction":2,"science":2}}

$ curl --include --max-time 10 -X GET 'http://localhost:51286/api/books?genre=fantasy&read=true&sort=title'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
X-Total-Count: 2
Content-Type: application/json; charset=utf-8
Content-Length: 615
ETag: W/"267-88Lco6PxUf4b8fw9hPmV0NJC4O0"
Date: Sun, 20 Dec 2026 19:05:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"A Wizard of Earthsea","author":{"name":"Ursula K. Le Guin","id":"6b2826f40b85f862b2a647ed"},"year":1968,"genre":"fantasy","read":true,"rating":4,"tags":["magic","coming-of-age"],"createdAt":"2026-12-20T19:05:24.304Z","updatedAt":"2026-12-20T19:05:24.304Z","id":"6b2826f40b85f862b2a647f3"},{"title":"The Left Hand of Darkness","author":{"name":"Ursula K. Le Guin","id":"6b2826f40b85f862b2a647ed"},"year":1969,"genre":"fantasy","read":true,"rating":5,"tags":["classic","hainish","award-winner"],"createdAt":"2026-12-20T19:05:24.304Z","updatedAt":"2026-12-20T19:05:24.304Z","id":"6b2826f40b85f862b2a647f2"}]

$ curl --include --max-time 10 -X GET http://localhost:51286/api/books/6b2826f40b85f862b2a647f3
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 298
ETag: W/"12a-DP0fsSVH0FMrKVwuoy71lc88MAQ"
Date: Sun, 20 Dec 2026 19:05:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"A Wizard of Earthsea","author":{"name":"Ursula K. Le Guin","id":"6b2826f40b85f862b2a647ed"},"year":1968,"genre":"fantasy","read":true,"rating":4,"tags":["magic","coming-of-age"],"createdAt":"2026-12-20T19:05:24.304Z","updatedAt":"2026-12-20T19:05:24.304Z","id":"6b2826f40b85f862b2a647f3"}

$ curl --include --max-time 10 -X POST -H 'Content-Type: application/json' --data-raw '{"title":"Test Volume","author":"6b2826f40b85f862b2a647ed","year":2001,"genre":"fiction","read":true,"rating":4,"tags":[" Test "]}' http://localhost:51286/api/books
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b2826f5d47bd7a465ca9eea
Content-Type: application/json; charset=utf-8
Content-Length: 272
ETag: W/"110-J5nmJXdjfzt1rJEeLpp/NQ5ZQ/8"
Date: Sun, 20 Dec 2026 19:05:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Test Volume","author":{"name":"Ursula K. Le Guin","id":"6b2826f40b85f862b2a647ed"},"year":2001,"genre":"fiction","read":true,"rating":4,"tags":["test"],"createdAt":"2026-12-20T19:05:25.775Z","updatedAt":"2026-12-20T19:05:25.775Z","id":"6b2826f5d47bd7a465ca9eea"}

$ curl --include --max-time 10 -X POST -H 'Content-Type: application/json' --data-raw '{"title":"","year":1}' http://localhost:51286/api/books
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 159
ETag: W/"9f-kGF/l8eU38z3uC2IOPukOmNSRVc"
Date: Sun, 20 Dec 2026 19:05:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Path `author` is required.","Path `title` is required.","Path `year` (1) is less than minimum allowed value (1000)."]}

$ curl --include --max-time 10 -X POST -H 'Content-Type: application/json' --data-raw '{"title":"Test Volume","author":"6b2826f40b85f862b2a647ed","year":2001,"genre":"fiction","read":false,"rating":4,"tags":[" Test "]}' http://localhost:51286/api/books
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 99
ETag: W/"63-IUeoqD3SsXI0p+8K/mfu2y965rY"
Date: Sun, 20 Dec 2026 19:05:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Rating requires a read book and must be between 1 and 5"]}

$ curl --include --max-time 10 -X GET http://localhost:51286/api/books/not-an-id
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-b8Y5Y6vo6qbQane07iHn5KJzZdY"
Date: Sun, 20 Dec 2026 19:05:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid book ID"}

$ curl --include --max-time 10 -X GET http://localhost:51286/api/books/000000000000000000000000
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Sun, 20 Dec 2026 19:05:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}

$ curl --include --max-time 10 -X POST -H 'Content-Type: application/json' --data-raw '{"title":"Test Volume","author":"000000000000000000000000","year":2001,"genre":"fiction","read":true,"rating":4,"tags":[" Test "]}' http://localhost:51286/api/books
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 33
ETag: W/"21-jqjIm7gflH5qz/cWGbdYXRXiACw"
Date: Sun, 20 Dec 2026 19:05:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Author does not exist"}

$ curl --include --max-time 10 -X POST -H 'Content-Type: application/json' --data-raw '{"title":"test volume","author":"6b2826f40b85f862b2a647ed","year":2001,"genre":"fiction","read":true,"rating":4,"tags":[" Test "]}' http://localhost:51286/api/books
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 45
ETag: W/"2d-6kgcoi3YThF5d46D+/3Znhu01Cs"
Date: Sun, 20 Dec 2026 19:05:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Duplicate value for title, author"}

$ curl --include --max-time 10 -X DELETE http://localhost:51286/api/authors/6b2826f40b85f862b2a647ed
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 52
ETag: W/"34-wFkiFMxrDyZaGPNz+JYMpMzqPLQ"
Date: Sun, 20 Dec 2026 19:05:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete author who still has books"}

$ curl --include --max-time 10 -X GET http://localhost:51286/api/stats
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-wr/cb/Jj/KzUD7m2XFXKgFBZwDA"
Date: Sun, 20 Dec 2026 19:05:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":9,"read":6,"unread":3,"averageRating":4.5,"byGenre":{"science":2,"history":1,"fantasy":3,"fiction":3}}

$ curl --include --max-time 10 -X PATCH -H 'Content-Type: application/json' --data-raw '{"rating":5}' http://localhost:51286/api/books/6b2826f5d47bd7a465ca9eea
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 272
ETag: W/"110-V+E4n8Xr22yAGgjAGb9ieWFEi9k"
Date: Sun, 20 Dec 2026 19:05:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Test Volume","author":{"name":"Ursula K. Le Guin","id":"6b2826f40b85f862b2a647ed"},"year":2001,"genre":"fiction","read":true,"rating":5,"tags":["test"],"createdAt":"2026-12-20T19:05:25.775Z","updatedAt":"2026-12-20T19:05:26.075Z","id":"6b2826f5d47bd7a465ca9eea"}

$ curl --include --max-time 10 -X PUT -H 'Content-Type: application/json' --data-raw '{"title":"Revised Volume","author":"6b2826f40b85f862b2a647ed","year":2001,"genre":"fiction","read":true,"rating":4,"tags":[" Test "]}' http://localhost:51286/api/books/6b2826f5d47bd7a465ca9eea
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 275
ETag: W/"113-uHc90fSqhEJZUyXYfYeARCA8zfk"
Date: Sun, 20 Dec 2026 19:05:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Revised Volume","author":{"name":"Ursula K. Le Guin","id":"6b2826f40b85f862b2a647ed"},"year":2001,"genre":"fiction","read":true,"rating":4,"tags":["test"],"createdAt":"2026-12-20T19:05:25.775Z","updatedAt":"2026-12-20T19:05:26.115Z","id":"6b2826f5d47bd7a465ca9eea"}

$ curl --include --max-time 10 -X DELETE http://localhost:51286/api/books/6b2826f5d47bd7a465ca9eea
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Date: Sun, 20 Dec 2026 19:05:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

$ curl --include --max-time 10 -X DELETE http://localhost:51286/api/books/6b2826f5d47bd7a465ca9eea
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Sun, 20 Dec 2026 19:05:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```


## mongosh output

The shell ran against the local instance. The book stores an author ObjectId, which matches the author document’s _id. The compound index lists title and author and has unique set to true.

```javascript
db.books.findOne()
{
  _id: ObjectId('6b2826f40b85f862b2a647f2'),
  title: 'The Left Hand of Darkness',
  author: ObjectId('6b2826f40b85f862b2a647ed'),
  year: 1969,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: [ 'classic', 'hainish', 'award-winner' ],
  __v: 0,
  createdAt: ISODate('2026-12-20T19:05:24.304Z'),
  updatedAt: ISODate('2026-12-20T19:05:24.304Z')
}
```

```javascript
db.authors.findOne()
{
  _id: ObjectId('6b2826f40b85f862b2a647ed'),
  name: 'Ursula K. Le Guin',
  born: 1929,
  __v: 0,
  createdAt: ISODate('2026-12-20T19:05:24.295Z'),
  updatedAt: ISODate('2026-12-20T19:05:24.295Z')
}
```

```javascript
db.books.getIndexes()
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
```


## Reasoning questions

### 1. Persistence

Restarting the API and then restarting the local MongoDB process with the same data directory both left eight books. Starting MongoDB with a fresh directory gave zero books. The named volume in `compose.yaml` is intended to retain data across container replacement, but I could not run the Docker commands here.

### 2. Unique index

Creating the same book twice produced a `MongoServerError` with code `11000`. The database enforces the unique index when it writes the document, and the error helper converts that code to HTTP 409. Mongoose's `unique` option declares an index and does not run as a field validator.

### 3. Update validators

In a scratch run, `findByIdAndUpdate` accepted the future year without options. With `runValidators: true`, it raised a `ValidationError` for the year. The routes load the document, apply changes and call `save()` so validation can consider the whole book.

### 4. Missing and malformed IDs

The API rejects a malformed ID with 400 before querying. A well-formed ID can be queried normally, but Mongoose returns `null` when no document matches. The route responds with 404 in that case.

### 5. Embedding and references

Tags are short values belonging to a book, so they are stored inside it. Authors have their own records and can be shared by many books. If tags acquired descriptions and were managed across books, a separate tag collection might make sense.

### 6. Integrity and populate

In the isolated database, deleting an author directly left a book whose populated author was `null`. The API checks for books before deleting an author to prevent that outcome in normal use. For a list with one populated author path, Mongoose usually sends one book query and one author query for the distinct IDs.

### 7. Configuration

The local connection string can be set through `MONGODB_URI` in the server environment or the local `.env` file. The repository includes an example file, and the server has a local default. A different database can be selected without changing the source code.

## Self-study

- The [Mongoose index documentation](https://mongoosejs.com/docs/guide.html#indexes) describes compound indexes. The book index combines title and author with an English collation at strength 2. A differently capitalized duplicate returned 409 in the test.
- The [validation guide](https://mongoosejs.com/docs/validation.html) explains validation on save and the limits of update validators. The scratch experiment above showed why the routes save the full document.
- The [Mongoose API](https://mongoosejs.com/docs/api/mongoose.html) distinguishes `isValidObjectId`, which checks whether a value can be cast, from `isObjectIdOrHexString`, which accepts ObjectIds or 24-character hex strings. The routes use the latter for IDs.
- The [lean guide](https://mongoosejs.com/docs/tutorials/lean.html) explains that lean queries return plain objects. They do not run the document's `toJSON` transform, so these routes use Mongoose documents.
- The [populate guide](https://mongoosejs.com/docs/populate.html) describes fetching referenced documents. A debug run showed a book query and an author query using `$in` for the author IDs, along with index initialization messages.
- The statistics routes use aggregation to group books in MongoDB. Sorting by rating uses MongoDB's normal ordering, which puts null ratings first in ascending order and last in descending order.
- The [Docker Compose logs reference](https://docs.docker.com/reference/cli/docker/compose/logs/) describes `docker compose logs mongo` for viewing the service output. Docker was unavailable for this run.

## Challenges

The original files were nested under repeated server and client directories. Restoring the layout also exposed an old owner field in the book schema, which was removed for this assignment. The isolated database run checked the API and persistence while leaving the Docker-specific experiment outstanding.
