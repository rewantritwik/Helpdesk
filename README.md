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

- Node.js 18 or newer and npm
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

| Variable         | What it does                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------ |
| `PORT`           | Port used by the Express server; defaults to `5000` in `server.js`                         |
| `MONGO_URI`      | MongoDB connection string used by the backend                                              |
| `MONGO_URI_TEST` | MongoDB connection string used by the test suite; its database name must end in `_test`    |
| `JWT_SECRET`     | Secret used to sign and verify JWTs; the server refuses to issue tokens when it is missing |
| `JWT_EXPIRES_IN` | JWT lifetime, for example `7d` or `1h`; defaults to `7d`                                   |

## Run the tests

The server tests use the local MongoDB test database and clear the users and
tickets collections before every test.

```bash
cd server
npm test
```

The suite contains **25 Vitest cases** covering registration and login,
protected-route authentication, user-list authorization, employee and admin
ticket visibility and editing, ticket assignment and status creation rules,
ticket validation, and owner/comment authorization.

## Try it

1. Register an employee account in the app.
2. From the `server` folder, create an admin account with the make-admin
   script:

   ```bash
   npm run make-admin -- "Admin Name" "admin@example.com" "<password>"
   ```

3. Log in as the employee to see the employee ticket view.
4. Log out, then log in as the admin to see the admin ticket view and
   assignment controls.

## API

| Method | Route                       | Who can call it       | What it does                                                                                   |
| ------ | --------------------------- | --------------------- | ---------------------------------------------------------------------------------------------- |
| GET    | `/api/health`               | Public                | Reports server status and MongoDB connection state                                             |
| POST   | `/api/auth/register`        | Public                | Creates an employee account and returns a JWT                                                  |
| POST   | `/api/auth/login`           | Public                | Logs in and returns a JWT                                                                      |
| GET    | `/api/auth/me`              | Authenticated user    | Returns the current user                                                                       |
| POST   | `/api/tickets`              | Authenticated user    | Creates a ticket; employees start at `open`, admins can choose status                          |
| GET    | `/api/tickets`              | Authenticated user    | Lists tickets; employees see only their own, admins see all                                    |
| GET    | `/api/tickets/:id`          | Ticket owner or admin | Returns one ticket with creator and assignee details                                           |
| PATCH  | `/api/tickets/:id`          | Ticket owner or admin | Owners can edit title, description, and priority; admins can also change status and assignment |
| DELETE | `/api/tickets/:id`          | Ticket owner or admin | Deletes one ticket                                                                             |
| POST   | `/api/tickets/:id/comments` | Ticket owner or admin | Adds a comment to a ticket                                                                     |
| GET    | `/api/users`                | Admin                 | Lists `_id`, `name`, `email`, and `role` for every user                                        |

## Known limitations

- The ticket list has filters but no pagination or search.
- There is no password-reset or email-verification flow.
- The application does not upload files or attachments.
- The backend test suite requires a local MongoDB server.
- The JWT is stored in `localStorage`, so it is exposed if the page has an
  XSS bug.
- There is no rate limiting on login.
- There are no frontend tests; only backend API tests are included.
- Admins can only be created from the command line with the make-admin script.
- Ticket deletion is available through the API only; the frontend has no
  delete button or delete request.
- JWT signing is repeated in the register and login controllers; the shared
  utility only verifies tokens because the middleware uses `verifyToken`.

## Screenshots

Place submitted screenshots in `docs/screenshots/`.

| Page             | Screenshot                                        |
| ---------------- | ------------------------------------------------- |
| Login            | TODO: add `docs/screenshots/login.png`            |
| Ticket list      | TODO: add `docs/screenshots/ticket-list.png`      |
| Ticket detail    | TODO: add `docs/screenshots/ticket-detail.png`    |
| Admin assignment | TODO: add `docs/screenshots/admin-assignment.png` |

## AI Development Experience

TODO: Add your AI development experience here.

## AI Development Experience

- Used the **Code0** VS Code extension to build most of the app.
- Used Claude separately for planning, debugging and reviewing Code0's output.
- Ran the app and the tests myself instead of trusting AI summaries.

### Code0 tasks

1. **Full-stack scaffold**
   - Asked: create the Express/MongoDB backend and React/Vite frontend for a helpdesk app.
   - Helped: generated models, routes, controllers and pages.
   - Verified: fixed startup errors myself, then registered and logged in.
   - Outcome: the app runs end to end.

2. **Ticket detail bug fix**
   - Asked: fix the error when opening a ticket.
   - Helped: found the ownership check compared the wrong value (`createdBy._id`).
   - Verified: opened tickets as owner, another employee and admin.
   - Outcome: only owners and admins can open a ticket.

3. **Backend tests**
   - Asked: write Vitest and Supertest API tests.
   - Helped: second version worked, and one test found a real bug (passwords under 6 characters accepted), which Code0 then fixed.
   - Verified: ran `npm test` myself (15 passed at first, 25 now).
   - Outcome: 25 passing tests.

4. **Permissions and cleanup**
   - Asked: remove insecure defaults and enforce ticket rules.
   - Helped: removed the default JWT secret, made employees always create `open` tickets, made status and assignment admin-only.
   - Verified: checked the rules in tests and by logging in as employee and admin.
   - Outcome: employees cannot change status or assign tickets.

5. **Ticket assignment**
   - Asked: let admins assign and unassign tickets.
   - Helped: added admin-only `GET /api/users` and an "Assign to" dropdown.
   - Verified: assigned and unassigned a ticket in the app.
   - Outcome: admins can assign any ticket to a user.

### What went wrong

- Code0 inverted the ticket status logic.
- It re-created old broken `server.js` and `app.js` files.
- Its `VITE_API_URL` advice would have broken API calls.
- It said tests passed when it could not run them, so I re-ran them.
- Token field names did not match between controller and middleware; I fixed it with Claude's help.

### What I learned

- AI speeds up first drafts but makes confident mistakes.
- Run the code, write tests and check permissions by hand.
