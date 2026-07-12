// API key generation, hashing and verification for the public REST API.

import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import type { User } from "@prisma/client";

const PREFIX = "rvk_";

export function generateApiKey(): { key: string; prefix: string; hash: string } {
  const raw = randomBytes(24).toString("base64url");
  const key = `${PREFIX}${raw}`;
  return { key, prefix: key.slice(0, 12), hash: sha256(key) };
}

export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

// Resolve the owner of an API key presented on the public API.
export async function userForApiKey(key: string): Promise<User | null> {
  if (!key.startsWith(PREFIX)) return null;
  const record = await prisma.apiKey.findFirst({
    where: { hash: sha256(key) },
    include: { user: true },
  });
  if (!record) return null;
  await prisma.apiKey.update({
    where: { id: record.id },
    data: { lastUsedAt: new Date() },
  });
  return record.user;
}
