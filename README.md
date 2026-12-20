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
