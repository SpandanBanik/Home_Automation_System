import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { USERS } from "./users";

// Minimal auth: checks credentials against the hardcoded seeded USERS list.
// No DB lookup, no signup — matches the "manually seed 2-3 accounts" scope.
export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null;

        const found = USERS.find((u) => u.username === credentials.username);
        if (!found) return null;

        const valid = await bcrypt.compare(credentials.password, found.passwordHash);
        if (!valid) return null;

        return {
          id: found.username,
          name: found.username,
          role: found.role,
          roomId: found.roomId,
        } as any;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role;
        token.roomId = (user as any).roomId;
      }
      return token;
    },
    async session({ session, token }) {
      (session.user as any).role = token.role;
      (session.user as any).roomId = token.roomId;
      return session;
    },
  },
};
