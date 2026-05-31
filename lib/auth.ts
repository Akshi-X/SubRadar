import { AuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { query } from "@/lib/db";

export const authOptions: AuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      authorization: {
        params: {
          scope: "openid email profile https://www.googleapis.com/auth/gmail.readonly",
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (!account || !user.email) return false;

      const userId = user.id; // sub id from Google
      const email = user.email;
      const name = user.name || "";
      const accessToken = account.access_token || null;
      const refreshToken = account.refresh_token || null;
      
      // Calculate expiry date
      let tokenExpiry = null;
      if (account.expires_at) {
        tokenExpiry = new Date(account.expires_at * 1000);
      }

      try {
        await query(
          `INSERT INTO users (id, email, name, access_token, refresh_token, token_expiry)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET
             email = EXCLUDED.email,
             name = EXCLUDED.name,
             access_token = EXCLUDED.access_token,
             refresh_token = COALESCE(EXCLUDED.refresh_token, users.refresh_token),
             token_expiry = EXCLUDED.token_expiry`,
          [userId, email, name, accessToken, refreshToken, tokenExpiry]
        );
        return true;
      } catch (err) {
        console.error("Error saving user on signIn:", err);
        return true; 
      }
    },
    async jwt({ token, account, user }) {
      if (account && user) {
        token.accessToken = account.access_token;
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.userId;
      }
      (session as any).accessToken = token.accessToken;
      return session;
    },
  },
  pages: {
    signIn: "/",
    error: "/",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
