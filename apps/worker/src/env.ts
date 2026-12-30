import type { WorkersAi } from '@orc/server';
import type { Barry } from './barry.ts';
import type { Goose } from './goose.ts';
import type { Party } from './party.ts';
import type { Pint } from './pint.ts';
import type { World } from './world.ts';

/** The Worker's bindings, secrets and vars (#62 item 4). */
export interface Env {
  /** One Durable Object per world, named by the world's id. */
  WORLD: DurableObjectNamespace<World>;
  /** One Durable Object per party room, named by its code (#83). */
  PARTY: DurableObjectNamespace<Party>;
  /** And one per pub, the same way, for Where's Barry? (#89). */
  BARRY: DurableObjectNamespace<Barry>;
  /** And for Who's Got the Goose? (#95). */
  GOOSE: DurableObjectNamespace<Goose>;
  /** And for A Pint Too Farage. */
  PINT: DurableObjectNamespace<Pint>;
  /** How fast one address can open party rooms. */
  PARTY_LIMIT?: RateLimit;
  /** The world list the cron walks: `world:<id>` → when it was created. */
  WORLDS: KVNamespace;
  /** Workers AI, for narration. */
  AI?: WorkersAi;

  /** Secret: Neon's pooled (`-pooler`) connection string. */
  NEON_DB_URL: string;
  /** Secret: narration's fallback provider. Unset, Groq is skipped. */
  GROQ_API_KEY?: string;
  /** Secret: Web Push. Unset (or without the public key), pushes stay queued and go stale. */
  VAPID_PRIVATE_KEY?: string;
  /** Secret: the usage guard's project-scoped Neon API key (#70). */
  NEON_API_KEY?: string;

  /** Neon Auth's JWKS: `…/neondb/auth/.well-known/jwks.json`. */
  NEON_AUTH_JWKS_URL: string;
  /** The tokens' `iss`: the Neon Auth host's origin. */
  NEON_AUTH_ISSUER: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_SUBJECT?: string;
  /** For the usage guard (#70). */
  NEON_PROJECT_ID?: string;
  /**
   * Dev only, in `.dev.vars`: the usage guard's reading, in CU-h, instead of asking Neon (#70). Never a
   * deploy's var or secret.
   */
  DEV_GUTTER_CU_HOURS?: string;
}

/** The header the router hands the verified user id to the world's DO in. Only the router can set it. */
export const USER_HEADER = 'x-orc-user-id';
