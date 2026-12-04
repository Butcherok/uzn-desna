/** Учётные записи (ТЗ 9.1, 9.2; решение 069): только владелец. */
import type { FastifyInstance } from 'fastify';
import {
  createUser,
  createUserBodySchema,
  listUsers,
  resetPassword,
  updateUser,
  updateUserBodySchema,
} from '../domain/users.js';
import { parseBody, requireAuth, type AppDeps } from './http.js';

export function userRoutes(app: FastifyInstance, deps: AppDeps): void {
  const owner = { preHandler: requireAuth(deps, { roles: ['owner'] }) };

  app.get('/users', owner, async () => ({ items: await listUsers(deps.store) }));

  app.post('/users', owner, async (req, reply) => {
    const body = parseBody(createUserBodySchema, req.body);
    const out = await createUser(deps.store, req.auth!.user, body, deps.now());
    return reply.code(201).send(out);
  });

  app.patch<{ Params: { id: string } }>('/users/:id', owner, async (req) => {
    const body = parseBody(updateUserBodySchema, req.body);
    return updateUser(deps.store, req.auth!.user, req.params.id, body, deps.now());
  });

  app.post<{ Params: { id: string } }>('/users/:id/password-reset', owner, async (req) =>
    resetPassword(deps.store, req.auth!.user, req.params.id, deps.now()),
  );
}
