// Minimal structural typings for the Cloudflare bindings we use.
// Keeping them local avoids pulling Workers global types into the React admin build.

export interface D1Meta {
  duration?: number;
  changes?: number;
  last_row_id?: number;
  size_after?: number;
  changed_db?: boolean;
  rows_read?: number;
  rows_written?: number;
}

export interface D1Result<T = unknown> {
  results: T[];
  success: boolean;
  meta: D1Meta;
  error?: string;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = unknown>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  raw<T = unknown[]>(): Promise<T[]>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<{ count: number; duration: number }>;
}

export interface Fetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  /** One-time admin provisioning secret. Set with `wrangler pages secret put SETUP_TOKEN`. */
  SETUP_TOKEN?: string;
}

export interface AdminContext {
  id: number;
  username: string;
  display_name: string;
  sessionId: string;
  csrfToken: string;
}

export type AppEnv = {
  Bindings: Env;
  Variables: {
    admin: AdminContext;
  };
};
