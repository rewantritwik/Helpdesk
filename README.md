# Helpdesk Ticketing

A full-stack helpdesk ticketing application built with React, Vite, Express,
MongoDB, Mongoose, and JWT authentication.

## Problem it solves

Helpdesk Ticketing gives employees a simple way to submit support requests and
track their own tickets. Administrators can see every ticket, assign work,
change status, and manage the support queue.

## Features

### Employee features

- Register for an employee account and sign in.
- View only tickets created by the signed-in employee.
- Create tickets with a title, description, and priority.
- Open a ticket created by the employee and see the creator's name.
- Edit the employee's own ticket title, description, and priority.
- Add comments to the employee's own tickets.
- Filter the ticket list by status and priority.
- Log out.

### Admin features

- Sign in as an administrator.
- View all tickets.
- Open any ticket.
- Edit ticket title, description, and priority.
- Create a ticket with an initial status.
- Move ticket status through `open` -> `in-progress` -> `resolved`.
- Assign or unassign any ticket through a user dropdown.
- Fetch the complete user list for assignment.
- Add comments to tickets.

## Tech stack

- Frontend: React 18, Vite, React Router, Axios
- Backend: Node.js, Express
- Database: MongoDB with Mongoose
- Authentication: JWT and bcrypt
- Server tests: Vitest and Supertest

## Architecture

```text
Browser
  |
  | React Router / Axios
  v
client/ (React + Vite)
  |
  | HTTP /api
  v
server/ (Express)
  |
  | Mongoose
  v
MongoDB
```

### Folder structure

```text
.
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── api/client.js
│       ├── components/
│       ├── context/AuthContext.jsx
│       ├── pages/
│       ├── App.jsx
│       ├── main.jsx
│       └── style.css
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── vitest.config.js
│   ├── scripts/
│   │   └── makeAdmin.js
│   └── src/
│       ├── app.js
│       ├── config/db.js
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── tests/
│       └── utils/
├── docs/
│   └── screenshots/
└── README.md
```

## Data model

### User

- `name`: required string
- `email`: required, unique, lowercase string
- `password`: required string, hashed with bcrypt before save
- `role`: `employee` or `admin`; defaults to `employee`
- timestamps

### Ticket

- `title`: required string
- `description`: string
- `priority`: `low`, `medium`, or `high`
- `status`: `open`, `in-progress`, or `resolved`
- `createdBy`: reference to the creating user
- `assignedTo`: reference to a user or `null`
- `comments`: embedded comment array with `content`, `author`, and `createdAt`
- timestamps

## Setup and installation

### Prerequisites

- Node.js and npm
- A running local MongoDB server

### Backend

```bash
cd server
npm install
cp .env.example .env
```

Windows `cmd`:

```cmd
copy .env.example .env
```

Edit `.env` and replace the example values. `MONGO_URI_TEST` must use a
database name ending in `_test`.

### Frontend

```bash
cd client
npm install
cp .env.example .env
```

Windows `cmd`:

```cmd
copy .env.example .env
```

The frontend uses `VITE_API_URL` as the Axios base URL. If it is omitted,
Axios uses `/api`, and the Vite development server proxies `/api` to
`http://localhost:5000`.

`client/.env.example` exists. Leave `VITE_API_URL` unset in local development;
if you set it, the URL must end in `/api`.

## Run the backend and frontend

Start the backend:

```bash
cd server
npm run dev
```

Or run it without nodemon:

```bash
cd server
npm start
```

Start the frontend in another terminal:

```bash
cd client
npm run dev
```

The Vite frontend normally runs at `http://localhost:5173`.

## Create an admin user

Registration always creates an employee account. Create an admin through a
`makeAdmin.js` script from the `server` folder:

```bash
npm run make-admin -- "Admin Name" "admin@example.com" "change-this-password"
```

The script reads the name, email, and password as positional command-line
arguments in that order. The User model hashes the plain password before it
is stored.

## Environment variables

| Variable | What it does |
| --- | --- |
| `PORT` | Port used by the Express server; defaults to `5000` in `server.js` |
| `MONGO_URI` | MongoDB connection string used by the backend |
| `MONGO_URI_TEST` | MongoDB connection string used by the test suite; its database name must end in `_test` |
| `JWT_SECRET` | Secret used to sign and verify JWTs; the server refuses to issue tokens when it is missing |
| `JWT_EXPIRES_IN` | JWT lifetime, for example `7d` or `1h`; defaults to `7d` |

## Run the tests

The server tests use the local MongoDB test database and clear the users and
tickets collections before every test.

```bash
cd server
npm test
```

## API

| Method | Route | Who can call it | What it does |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Reports server status and MongoDB connection state |
| POST | `/api/auth/register` | Public | Creates an employee account and returns a JWT |
| POST | `/api/auth/login` | Public | Logs in and returns a JWT |
| GET | `/api/auth/me` | Authenticated user | Returns the current user |
| POST | `/api/tickets` | Authenticated user | Creates a ticket; employees start at `open`, admins can choose status |
| GET | `/api/tickets` | Authenticated user | Lists tickets; employees see only their own, admins see all |
| GET | `/api/tickets/:id` | Ticket owner or admin | Returns one ticket with creator and assignee details |
| PATCH | `/api/tickets/:id` | Ticket owner or admin | Owners can edit title, description, and priority; admins can also change status and assignment |
| DELETE | `/api/tickets/:id` | Ticket owner or admin | Deletes one ticket |
| POST | `/api/tickets/:id/comments` | Ticket owner or admin | Adds a comment to a ticket |
| GET | `/api/users` | Admin | Lists `_id`, `name`, `email`, and `role` for every user |

## Known limitations

- The ticket list has filters but no pagination or search.
- There is no password-reset or email-verification flow.
- The application does not upload files or attachments.
- The backend test suite requires a local MongoDB server.
- JWT signing is repeated in the register and login controllers; the shared
  utility only verifies tokens because the middleware uses `verifyToken`.

## Screenshots

Place submitted screenshots in `docs/screenshots/`.

| Page | Screenshot |
| --- | --- |
| Login | TODO: add `docs/screenshots/login.png` |
| Ticket list | TODO: add `docs/screenshots/ticket-list.png` |
| Ticket detail | TODO: add `docs/screenshots/ticket-detail.png` |
| Admin assignment | TODO: add `docs/screenshots/admin-assignment.png` |

## AI Development Experience

TODO: Add your AI development experience here.
