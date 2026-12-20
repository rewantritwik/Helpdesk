import 'dotenv/config';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it
} from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import User from '../models/User.js';
import Ticket from '../models/Ticket.js';

const DEFAULT_TEST_URI = 'mongodb://127.0.0.1:27017/helpdesk_test';
const testUri = process.env.MONGO_URI_TEST || DEFAULT_TEST_URI;
const databaseMatch = testUri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^/?]+)/);
const databaseName = databaseMatch ? decodeURIComponent(databaseMatch[1]) : '';

if (!databaseName.endsWith('_test')) {
  throw new Error('MONGO_URI_TEST must use a database name ending with _test');
}

process.env.JWT_SECRET = 'vitest-jwt-secret';

let app;

const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

const createUser = async ({
  name = 'Test Employee',
  email = 'employee@example.com',
  password = 'password123',
  role = 'employee'
} = {}) => User.create({ name, email, password, role });

const login = async (email, password = 'password123') => request(app)
  .post('/api/auth/login')
  .send({ email, password });

const loginAndGetToken = async (email, password = 'password123') => {
  const response = await login(email, password);
  expect(response.status).toBe(200);
  return response.body.token;
};

const createTicket = async (
  token,
  title = 'Test ticket',
  priority = 'medium',
  status
) => {
  const response = await request(app)
    .post('/api/tickets')
    .set(authHeader(token))
    .send({ title, priority, ...(status ? { status } : {}) });

  expect(response.status).toBe(201);
  return response.body;
};

beforeAll(async () => {
  await mongoose.connect(testUri);
  ({ default: app } = await import('../app.js'));
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Ticket.deleteMany({})
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('registration', () => {
  it('registers a user and returns a JWT', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'New Employee',
        email: 'new@example.com',
        password: 'password123'
      });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      name: 'New Employee',
      email: 'new@example.com',
      role: 'employee'
    });
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('rejects a duplicate email', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'First',
        email: 'duplicate@example.com',
        password: 'password123'
      });

    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Second',
        email: 'duplicate@example.com',
        password: 'password123'
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Email already registered');
  });

  it('rejects a short password', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Short Password',
        email: 'short@example.com',
        password: '123'
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Password must be at least 6 characters');
  });

  it('ignores a role sent in the registration body', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Role Test',
        email: 'role@example.com',
        password: 'password123',
        role: 'admin'
      });

    expect(response.status).toBe(201);
    expect(response.body.role).toBe('employee');
  });
});

describe('login', () => {
  it('logs in with the correct password', async () => {
    await createUser({
      name: 'Login User',
      email: 'login@example.com',
      password: 'password123'
    });

    const response = await login('login@example.com', 'password123');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      email: 'login@example.com',
      role: 'employee'
    });
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('rejects a wrong password', async () => {
    await createUser({
      email: 'wrong@example.com',
      password: 'password123'
    });

    const response = await login('wrong@example.com', 'wrong-password');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid email or password');
  });
});

describe('protected routes', () => {
  it('rejects a request without a token', async () => {
    const response = await request(app).get('/api/tickets');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Not authorized, no token');
  });

  describe('user list', () => {
    it('an admin gets every user without passwords', async () => {
      await createUser({ name: 'Employee', email: 'employee@example.com' });
      await createUser({
        name: 'Admin',
        email: 'admin@example.com',
        role: 'admin'
      });
      const adminToken = await loginAndGetToken('admin@example.com');

      const response = await request(app)
        .get('/api/users')
        .set(authHeader(adminToken));

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toEqual({
        _id: expect.any(String),
        name: expect.any(String),
        email: expect.any(String),
        role: expect.any(String)
      });
      expect(response.body[0]).not.toHaveProperty('password');
    });

    it('an employee gets 403 from the user list', async () => {
      await createUser({ email: 'employee@example.com' });
      const employeeToken = await loginAndGetToken('employee@example.com');

      const response = await request(app)
        .get('/api/users')
        .set(authHeader(employeeToken));

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Not authorized to access this route');
    });

    it('the user list rejects a request with no token', async () => {
      const response = await request(app).get('/api/users');

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Not authorized, no token');
    });
  });

  it('rejects a bad token', async () => {
    const response = await request(app)
      .get('/api/tickets')
      .set(authHeader('not-a-valid-token'));

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Not authorized, token failed');
  });
});

describe('ticket visibility and authorization', () => {
  it('lets an employee see only their own tickets', async () => {
    await createUser({ name: 'Employee One', email: 'one@example.com' });
    await createUser({ name: 'Employee Two', email: 'two@example.com' });
    const oneToken = await loginAndGetToken('one@example.com');
    const twoToken = await loginAndGetToken('two@example.com');

    await createTicket(oneToken, 'Employee one ticket');
    await createTicket(twoToken, 'Employee two ticket');

    const response = await request(app)
      .get('/api/tickets')
      .set(authHeader(oneToken));

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].title).toBe('Employee one ticket');
  });

  it("an employee cannot open another employee's ticket", async () => {
    await createUser({ name: 'Owner', email: 'owner@example.com' });
    await createUser({ name: 'Other', email: 'other@example.com' });
    const ownerToken = await loginAndGetToken('owner@example.com');
    const otherToken = await loginAndGetToken('other@example.com');
    const ticket = await createTicket(ownerToken, 'Private ticket');

    const response = await request(app)
      .get(`/api/tickets/${ticket._id}`)
      .set(authHeader(otherToken));

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Not authorized to view this ticket');
  });

  it("an employee can open their own ticket and gets the creator's name", async () => {
    await createUser({ name: 'Ticket Owner', email: 'owner@example.com' });
    const ownerToken = await loginAndGetToken('owner@example.com');
    const ticket = await createTicket(ownerToken, 'Owned ticket');

    const response = await request(app)
      .get(`/api/tickets/${ticket._id}`)
      .set(authHeader(ownerToken));

    expect(response.status).toBe(200);
    expect(response.body.createdBy.name).toBe('Ticket Owner');
  });

  it("an employee cannot change a ticket's status", async () => {
    await createUser({ email: 'employee@example.com' });
    const employeeToken = await loginAndGetToken('employee@example.com');
    const ticket = await createTicket(employeeToken);

    const response = await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .set(authHeader(employeeToken))
      .send({ status: 'in-progress' });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Only admins can assign tickets or change status');
  });

  it('an employee can edit their own title but cannot assign it', async () => {
    await createUser({ email: 'employee@example.com' });
    const employeeToken = await loginAndGetToken('employee@example.com');
    const ticket = await createTicket(employeeToken, 'Original title');
    const assignee = await createUser({
      name: 'Assignee',
      email: 'assignee@example.com'
    });

    const titleResponse = await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .set(authHeader(employeeToken))
      .send({ title: 'Updated title' });
    const assignmentResponse = await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .set(authHeader(employeeToken))
      .send({ assignedTo: assignee._id.toString() });

    expect(titleResponse.status).toBe(200);
    expect(titleResponse.body.title).toBe('Updated title');
    expect(assignmentResponse.status).toBe(403);
    expect(assignmentResponse.body.message).toBe(
      'Only admins can assign tickets or change status'
    );
  });

  it('an admin sees all tickets and can change status', async () => {
    await createUser({ name: 'Employee One', email: 'one@example.com' });
    await createUser({ name: 'Employee Two', email: 'two@example.com' });
    await createUser({
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin'
    });
    const oneToken = await loginAndGetToken('one@example.com');
    const twoToken = await loginAndGetToken('two@example.com');
    const adminToken = await loginAndGetToken('admin@example.com');
    const firstTicket = await createTicket(oneToken, 'First ticket');
    await createTicket(twoToken, 'Second ticket');

    const listResponse = await request(app)
      .get('/api/tickets')
      .set(authHeader(adminToken));
    const updateResponse = await request(app)
      .patch(`/api/tickets/${firstTicket._id}`)
      .set(authHeader(adminToken))
      .send({ status: 'in-progress' });

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toHaveLength(2);
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.status).toBe('in-progress');
  });

  it('an admin can assign a ticket to a valid user', async () => {
    await createUser({ email: 'employee@example.com' });
    await createUser({ email: 'admin@example.com', role: 'admin' });
    await createUser({ name: 'Valid Assignee', email: 'valid@example.com' });
    const employeeToken = await loginAndGetToken('employee@example.com');
    const adminToken = await loginAndGetToken('admin@example.com');
    const assignee = await User.findOne({ email: 'valid@example.com' });
    const ticket = await createTicket(employeeToken);

    const response = await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .set(authHeader(adminToken))
      .send({ assignedTo: assignee._id.toString() });

    expect(response.status).toBe(200);
    expect(response.body.assignedTo.toString()).toBe(assignee._id.toString());
  });

  it('an admin can unassign a ticket', async () => {
    await createUser({ email: 'employee@example.com' });
    await createUser({ email: 'admin@example.com', role: 'admin' });
    await createUser({ email: 'assignee@example.com' });
    const employeeToken = await loginAndGetToken('employee@example.com');
    const adminToken = await loginAndGetToken('admin@example.com');
    const assignee = await User.findOne({ email: 'assignee@example.com' });
    const ticket = await createTicket(employeeToken);

    await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .set(authHeader(adminToken))
      .send({ assignedTo: assignee._id.toString() });

    const nullResponse = await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .set(authHeader(adminToken))
      .send({ assignedTo: null });
    const emptyResponse = await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .set(authHeader(adminToken))
      .send({ assignedTo: '' });

    expect(nullResponse.status).toBe(200);
    expect(nullResponse.body.assignedTo).toBeNull();
    expect(emptyResponse.status).toBe(200);
    expect(emptyResponse.body.assignedTo).toBeNull();
  });

  it('an admin cannot assign an unknown user id', async () => {
    await createUser({ email: 'employee@example.com' });
    await createUser({ email: 'admin@example.com', role: 'admin' });
    const employeeToken = await loginAndGetToken('employee@example.com');
    const adminToken = await loginAndGetToken('admin@example.com');
    const ticket = await createTicket(employeeToken);

    const response = await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .set(authHeader(adminToken))
      .send({ assignedTo: 'aaaaaaaaaaaaaaaaaaaaaaaa' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('assignedTo user does not exist');
  });
});

describe('ticket creation status', () => {
  it('an employee always starts a ticket as open', async () => {
    await createUser({ email: 'employee@example.com' });
    const employeeToken = await loginAndGetToken('employee@example.com');

    const ticket = await createTicket(
      employeeToken,
      'Employee status',
      'medium',
      'resolved'
    );

    expect(ticket.status).toBe('open');
  });

  it('an admin can choose the initial ticket status', async () => {
    await createUser({ email: 'admin@example.com', role: 'admin' });
    const adminToken = await loginAndGetToken('admin@example.com');

    const ticket = await createTicket(
      adminToken,
      'Admin status',
      'medium',
      'resolved'
    );

    expect(ticket.status).toBe('resolved');
  });
});

describe('ticket validation', () => {
  it('returns validation errors for missing title, invalid priority and invalid status', async () => {
    await createUser({ email: 'validation@example.com' });
    const token = await loginAndGetToken('validation@example.com');

    const missingTitle = await request(app)
      .post('/api/tickets')
      .set(authHeader(token))
      .send({ priority: 'low' });
    const invalidPriority = await request(app)
      .post('/api/tickets')
      .set(authHeader(token))
      .send({ title: 'Bad priority', priority: 'urgent' });
    const invalidStatus = await request(app)
      .post('/api/tickets')
      .set(authHeader(token))
      .send({ title: 'Bad status', status: 'waiting' });

    expect(missingTitle.status).toBe(400);
    expect(missingTitle.body.message).toBe('Title is required');
    expect(invalidPriority.status).toBe(400);
    expect(invalidPriority.body.message).toBe('Priority must be low, medium or high');
    expect(invalidStatus.status).toBe(400);
    expect(invalidStatus.body.message).toBe('Status must be open, in-progress or resolved');
  });
});

describe('comments', () => {
  it('lets the owner add a comment', async () => {
    await createUser({ email: 'owner@example.com' });
    const ownerToken = await loginAndGetToken('owner@example.com');
    const ticket = await createTicket(ownerToken);

    const response = await request(app)
      .post(`/api/tickets/${ticket._id}/comments`)
      .set(authHeader(ownerToken))
      .send({ content: 'Owner comment' });

    expect(response.status).toBe(200);
    expect(response.body.at(-1)).toMatchObject({
      content: 'Owner comment'
    });
  });

  it('rejects another employee commenting on the ticket', async () => {
    await createUser({ email: 'owner@example.com' });
    await createUser({ email: 'other@example.com' });
    const ownerToken = await loginAndGetToken('owner@example.com');
    const otherToken = await loginAndGetToken('other@example.com');
    const ticket = await createTicket(ownerToken);

    const response = await request(app)
      .post(`/api/tickets/${ticket._id}/comments`)
      .set(authHeader(otherToken))
      .send({ content: 'Not allowed' });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Not authorized to comment on this ticket');
  });
});
