import GitHub from '@auth/core/providers/github';
import { Anonymous } from '@convex-dev/auth/providers/Anonymous';
import { convexAuth, getAuthUserId } from '@convex-dev/auth/server';
import { err, isErr, ok } from '#lib/result';

import type { Doc } from './_generated/dataModel';
import type { MutationCtx, QueryCtx } from './_generated/server';

import { query } from './_generated/server';

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [Anonymous, GitHub],
});

const UnauthenticatedError = 'Not authenticated';
const SignedInRequiredError = 'Sign in with GitHub required';

type AuthCtx = MutationCtx | QueryCtx;

export function getUserDisplayName(user: Pick<Doc<'users'>, 'email' | 'name'>) {
  return user.name?.trim() ?? user.email?.trim() ?? 'Player';
}

export const getUserIdFromCtx = async (ctx: QueryCtx) => {
  const userId = await getAuthUserId(ctx);
  if (!userId) return err(UnauthenticatedError);
  return ok(userId);
};

export async function getViewer(ctx: AuthCtx) {
  const userId = await getAuthUserId(ctx);
  if (!userId) return null;

  const user = await ctx.db.get('users', userId);

  if (!user) {
    throw new Error('Convex auth bug: user not found');
  }

  return { userId, user };
}

export async function requireUser(ctx: AuthCtx) {
  const viewer = await getViewer(ctx);

  if (!viewer) {
    throw new Error(UnauthenticatedError);
  }

  return viewer;
}

export async function requireSignedInUser(ctx: AuthCtx) {
  const viewer = await requireUser(ctx);

  if (viewer.user.isAnonymous) {
    throw new Error(SignedInRequiredError);
  }

  return viewer;
}

export const getUser = query({
  args: {},
  handler: async ctx => {
    const userId = await getUserIdFromCtx(ctx);
    if (isErr(userId)) return userId;

    const user = await ctx.db.get('users', userId.value);
    if (!user) return err('Convex auth bug: user not found');

    return ok(user);
  },
});
