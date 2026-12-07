# Reading List — Assignment 10

A React client and Express 5 API backed by MongoDB 8. Each book references an author and stores its tags in the book document.

## Run locally

Use the current Node.js LTS, npm, and Docker with Compose. From the repository root, start MongoDB:

```sh
docker compose up -d
```

From the repository root, set up the server in PowerShell:

```powershell
cd server
Copy-Item .env.example .env
npm ci
npm run seed
npm run dev
```

The API runs at `http://localhost:3000/api`. Run `npm start` for the server without watch mode. Seeding clears both collections and recreates four authors and eight books. Seed only when you want to reset the data.

In another terminal at the repository root, set up the client:

```powershell
cd client
Copy-Item .env.example .env
npm ci
npm run dev
```

Open `http://localhost:5173`. Run `npm run build` to build the client.

| Variable | File | Default |
| --- | --- | --- |
| `PORT` | `server/.env` | `3000` |
| `CLIENT_ORIGIN` | `server/.env` | `http://localhost:5173` |
| `MONGODB_URI` | `server/.env` | `mongodb://127.0.0.1:27017/readinglist` |
| `VITE_API_URL` | `client/.env` | `http://localhost:3000/api` |

If you use Atlas, put its URI in your local `server/.env`. The Compose service binds only to localhost and stores its data in the `mongo_data` volume.

## File organization

- `compose.yaml` defines the MongoDB service and volume.
- `server/models/` contains both schemas and their shared JSON transform. `server/database.js` connects to MongoDB and waits for the indexes.
- `server/server.js` defines the books, authors, and stats routes. `server/bookQuery.js` parses list options and `server/http.js` handles API errors.
- `server/seed.js` resets the database to the sample data.
- `client/src/api/` handles HTTP requests and exposes separate books and authors modules. `client/src/components/` contains the forms, filters, and lists.

## Book list behavior

`GET /api/books` accepts `genre`, `read`, `author`, `tag`, `q`, `sort`, `order`, `limit`, and `page`. The default is ten books per page in creation order, oldest first. `X-Total-Count` reports the total after filtering and before paging. Books with a null rating appear first in ascending order and last in descending order because MongoDB sorts null below numeric values. [BSON comparison order](https://www.mongodb.com/docs/manual/reference/bson-type-comparison-order/)

## Self-study notes

- A compound unique index on `title` and `author` lets different authors use the same title. The index uses English collation at strength 2 so case differences compare equal while accented characters remain distinguishable. [MongoDB case-insensitive indexes](https://www.mongodb.com/docs/manual/core/index-case-insensitive/)
- The statistics pipeline groups by genre and counts books and ratings in MongoDB. JavaScript combines those small group totals and rounds the overall average to one decimal place. [MongoDB `$group`](https://www.mongodb.com/docs/manual/reference/operator/aggregation/group/)
- `isValidObjectId` accepts values Mongoose can cast, including some values other than hex strings. The routes use `isObjectIdOrHexString` with a string check to accept only 24-character hex strings from HTTP. [Mongoose ObjectId checks](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.isObjectIdOrHexString())
- Mongoose debug mode logs collection methods and their arguments. It can show the book query, count query, and batched author lookup when checking a populated page. [Mongoose debug option](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.set())
- `lean()` returns plain objects and skips the document serialization transform, so the books and authors endpoints use hydrated documents. The transform exposes a string `id` and removes `_id` and `__v`. [Mongoose lean queries](https://mongoosejs.com/docs/tutorials/lean.html)
- Run `docker compose logs mongo` to inspect MongoDB startup, or add `--follow` to keep watching. [Docker Compose logs](https://docs.docker.com/reference/cli/docker/compose/logs/)

## Challenges

- A book update can change the meaning of a rating without changing the rating itself. Full-document validation checks the existing rating when a PATCH changes only `read`.
- The client needs the total when the API runs on another port. CORS exposes `X-Total-Count` so the browser can read it and calculate the last page.

## Reasoning questions

1. **Persistence.** The database still contained eight books after restarting Express and after restarting the local MongoDB 8 process with the same data directory. Docker was unavailable in the verification environment, so the Compose teardown commands remain untested. With Compose, `down` is expected to preserve the named `mongo_data` volume mounted at `/data/db`, while `down -v` removes it and gives the next container an empty data directory. [Docker Compose down](https://docs.docker.com/reference/cli/docker/compose/down/)
2. **Unique index.** Creating a second book with the same author and title in a different case produced a `MongoServerError` with code `11000`. The `unique` option creates an index that MongoDB enforces at write time. The shared error handler maps `11000` to HTTP `409`. [Mongoose validation](https://mongoosejs.com/docs/validation.html#the-unique-option-is-not-a-validator)
3. **Update validators.** A scratch `findByIdAndUpdate` call without options saved a year ten years into the future. With `runValidators: true`, the next future-year update raised `ValidationError`, and the original year was restored after the experiment. The API loads the book, applies the changes, validates all fields, and saves it so a change to `read` is validated together with the current `rating`. [Mongoose update validators](https://mongoosejs.com/docs/validation.html#update-validators)
4. **Invalid or missing ID.** Mongoose would raise a `CastError` if it tried to query with a malformed ObjectId, so the API checks the hex format first and returns `400`. For a well-formed ID with no matching document, `findById` returns `null` and the API returns `404`. [Mongoose query casting](https://mongoosejs.com/docs/tutorials/query_casting.html)
5. **Embedding and referencing.** Tags are short strings belonging to a book, so they can be read or changed with that book in one operation. Authors can be shared by multiple books and edited independently, so each book stores an author ID. A shared tag catalog with global renaming and descriptions would make tags a candidate for references too.
6. **Integrity and population.** Deleting an author directly through Mongoose bypassed the API's integrity guard. Fetching one of the author's books returned `author: null`, and the author was restored afterward. Debug logging showed one `books.find` and one `authors.find` for a populated list, so a ten-book list still uses two queries for the populated page and one additional query for the API's total count. [Mongoose populate](https://mongoosejs.com/docs/populate.html)
7. **Secrets and configuration.** The default local URI appears in `server/database.js` and `server/.env.example`, both suitable for version control. A classmate can set `MONGODB_URI` in the ignored `server/.env` file or the host environment. Hosted credentials belong in those runtime settings.

## HTTP evidence

The output below was captured using `curl --include` against Express and MongoDB 8 on temporary loopback ports. The standard setup above uses port 3000 for Express and 27017 for MongoDB.

**Statistics before creating a book**

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 99
ETag: W/"63-lUJN3PyHmsXbyINhqvhWy/u2gj4"
Date: Mon, 30 Nov 2026 15:00:57 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":5,"unread":3,"averageRating":4.2,"byGenre":{"science":2,"fantasy":2,"fiction":4}}
```

**List filtered by genre and read status, with a one-book page**

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
X-Total-Count: 3
Content-Type: application/json; charset=utf-8
Content-Length: 264
ETag: W/"108-dspqATwQM4Bc/FY2nlWSXXHdewo"
Date: Mon, 30 Nov 2026 15:00:57 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"Emma","author":{"name":"Jane Austen","id":"6b0d8fa883b231ab347d9870"},"year":1815,"genre":"fiction","read":true,"rating":4,"tags":["classic"],"createdAt":"2026-11-30T15:00:56.609Z","updatedAt":"2026-11-30T15:00:56.609Z","id":"6b0d8fa883b231ab347d9875"}]
```

**One book with a populated author**

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 262
ETag: W/"106-TEEc4PiTCwrEPOmQb90iakKxZYg"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Emma","author":{"name":"Jane Austen","id":"6b0d8fa883b231ab347d9870"},"year":1815,"genre":"fiction","read":true,"rating":4,"tags":["classic"],"createdAt":"2026-11-30T15:00:56.609Z","updatedAt":"2026-11-30T15:00:56.609Z","id":"6b0d8fa883b231ab347d9875"}
```

**Create a book**

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b0d8faa68bc3d44d6fdeb2d
Content-Type: application/json; charset=utf-8
Content-Length: 273
ETag: W/"111-8Qrw28cUV/vNHV1UIYbroKI8TB4"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Evidence [Edition]","author":{"name":"Jane Austen","id":"6b0d8fa883b231ab347d9870"},"year":2020,"genre":"history","read":true,"rating":5,"tags":["test"],"createdAt":"2026-11-30T15:00:58.143Z","updatedAt":"2026-11-30T15:00:58.143Z","id":"6b0d8faa68bc3d44d6fdeb2d"}
```

**Statistics after creating the book**

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-22iK8vMOI0Bf0YobZChp2/nqWOQ"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":9,"read":6,"unread":3,"averageRating":4.3,"byGenre":{"science":2,"history":1,"fantasy":2,"fiction":4}}
```

**Invalid body with field details**

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 161
ETag: W/"a1-ZB1p02GgKQeMrbY11kSEFQWZZ1c"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Path `author` is required.","Path `title` is required.","Path `year` (999) is less than minimum allowed value (1000)."]}
```

**Rating an unread book**

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 114
ETag: W/"72-W76UkHkMxaeGI8KrFe4vUvVakMA"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Rating must be an integer and is only allowed for books marked as read"]}
```

**Changing only read on a rated book**

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 114
ETag: W/"72-W76UkHkMxaeGI8KrFe4vUvVakMA"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Rating must be an integer and is only allowed for books marked as read"]}
```

**Malformed book ID**

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 22
ETag: W/"16-n3Xa9o2UYcMPQVvhmuzHPYV5wr0"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid ID"}
```

**Well-formed ID for a missing book**

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

**Book referencing a missing author**

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 33
ETag: W/"21-jqjIm7gflH5qz/cWGbdYXRXiACw"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Author does not exist"}
```

**Duplicate book with a different title case**

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 60
ETag: W/"3c-YJy0XpDp5agPe/8cl8QkvyagI8A"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book with this title and author already exists"}
```

**Delete an author with books**

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 61
ETag: W/"3d-rZQ+fb3PQfUYqBuRY6B3xhCwdq0"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"This author still has books and cannot be deleted"}
```

**Malformed JSON**

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-rCvUVKE9XRPlEbwk5NGm8Geuu0c"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Malformed JSON"}
```

**Repeated query parameter**

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 40
ETag: W/"28-Z5PqdVsao8StWoZkGz1sIZOR7rM"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Use a single value for genre"}
```

**PUT resets omitted optional fields**

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 269
ETag: W/"10d-QbNEk+tHLi6CVTB2/etO3D8POVs"
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Evidence [Edition]","author":{"name":"Jane Austen","id":"6b0d8fa883b231ab347d9870"},"year":2021,"genre":"other","read":false,"rating":null,"tags":[],"createdAt":"2026-11-30T15:00:58.143Z","updatedAt":"2026-11-30T15:00:58.936Z","id":"6b0d8faa68bc3d44d6fdeb2d"}
```

**Delete the book**

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Date: Mon, 30 Nov 2026 15:00:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

**Repeat the same delete**

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 15:00:59 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

**Statistics after restarting the Express server**

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 99
ETag: W/"63-lUJN3PyHmsXbyINhqvhWy/u2gj4"
Date: Mon, 30 Nov 2026 15:01:00 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":5,"unread":3,"averageRating":4.2,"byGenre":{"science":2,"fantasy":2,"fiction":4}}
```

## MongoDB shell inspection

These commands were run with the official mongosh against the local MongoDB 8 process. The book stores the author as an ObjectId, the author document stores the name, and the compound index enforces uniqueness for title and author. To reproduce with Compose, run `docker compose exec mongo mongosh readinglist` and enter the three commands below.

```text
db.books.findOne()
{
  _id: ObjectId('6b0d8fa883b231ab347d9874'),
  title: 'Pride and Prejudice',
  author: ObjectId('6b0d8fa883b231ab347d9870'),
  year: 1813,
  genre: 'fiction',
  read: true,
  rating: 5,
  tags: [ 'classic', 'romance' ],
  __v: 0,
  createdAt: ISODate('2026-11-30T15:00:56.609Z'),
  updatedAt: ISODate('2026-11-30T15:00:56.609Z')
}
```

```text
db.authors.findOne()
{
  _id: ObjectId('6b0d8fa883b231ab347d9870'),
  name: 'Jane Austen',
  born: 1775,
  __v: 0,
  createdAt: ISODate('2026-11-30T15:00:56.601Z'),
  updatedAt: ISODate('2026-11-30T15:00:56.601Z')
}
```

```text
db.books.getIndexes()
[
  { v: 2, key: { _id: 1 }, name: '_id_' },
  {
    v: 2,
    key: { title: 1, author: 1 },
    name: 'unique_title_author',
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
