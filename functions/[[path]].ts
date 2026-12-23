// Cloudflare Pages Functions catch-all entry point.
// Static assets (css, js, fonts, images, admin bundle) are excluded in dist/_routes.json
// and served directly by Cloudflare Pages; everything else is handled by the Hono app.
import { app } from '../src/server/app';
import type { Env } from '../src/server/env';

interface PagesContext {
  request: Request;
  env: Env;
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
  params: Record<string, string | string[]>;
  next(input?: Request | string, init?: RequestInit): Promise<Response>;
  functionPath?: string;
  data: Record<string, unknown>;
}

export const onRequest = (context: PagesContext): Promise<Response> => {
  // The Pages context provides waitUntil/passThroughOnException used by Hono as the execution context.
  return Promise.resolve(app.fetch(context.request, context.env, context as never));
};
