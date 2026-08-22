// Paste the output of `npx ts-node prisma/seed.ts` here.
// 3 fixed accounts, seeded manually before the exhibition — no signup flow.

export type Role = "admin" | "user";

export interface SeededUser {
  username: string;
  passwordHash: string; // bcrypt hash
  role: Role;
  roomId: string | null; // null for admin
}

// PLACEHOLDER — replace with real bcrypt hashes from prisma/seed.ts output.
export const USERS = [
  { username: "admin", passwordHash: "$2a$10$zyRXggJw.fVs0WBNXeVmo.i8I35gX5gqx1fn6YHBTdNvvVq6t/JJa", role: "admin", roomId: null },
  { username: "user1", passwordHash: "$2a$10$.OyGGUC1SZVNkikbFpN7qOXKJxZVlls7SsKzY4x2DPeRjpZbSuJUK", role: "user", roomId: "roomA" },
  { username: "user2", passwordHash: "$2a$10$vzKC6w2V.ld9PKnorxPdYe5Rh0rk/7UNGLjJkiuBZlImkICSKP./u", role: "user", roomId: "roomB" },
];
