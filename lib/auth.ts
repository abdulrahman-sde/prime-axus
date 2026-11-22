import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP } from "better-auth/plugins";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { renderEmail } from "@/lib/email-template";
import { BUSINESS_NAME } from "@/constants/policies";

/** Feature flags derived from env. Safe to import on the server only. */
export const GOOGLE_LOGIN_ENABLED = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);
// Email codes need working email delivery, otherwise nobody could ever sign in.
const EMAIL_DELIVERY_CONFIGURED = Boolean(
  process.env.RESEND_API_KEY && process.env.EMAIL_FROM,
);
// In local development the code is printed to the server console instead, so
// the flow can be tested without Resend. Production requires real delivery.
export const EMAIL_CODE_LOGIN_ENABLED =
  EMAIL_DELIVERY_CONFIGURED || process.env.NODE_ENV !== "production";

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    // Password sign-in is for staff only. Customers use Google or an email
    // code, so password sign-up stays closed except when seeding the admin
    // (ALLOW_ADMIN_SEED=true, see prisma/seed.ts).
    enabled: true,
    disableSignUp: process.env.ALLOW_ADMIN_SEED !== "true",
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  ...(GOOGLE_LOGIN_ENABLED
    ? {
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          },
        },
      }
    : {}),
  // A social login must never merge into an existing account (for example the
  // ADMIN one). If a Google email already exists as a password account, the
  // sign-in is refused instead of linking.
  account: {
    accountLinking: { enabled: false },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
      "/sign-in/email-otp": { window: 60, max: 5 },
      "/email-otp/send-verification-otp": { window: 60, max: 3 },
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "CUSTOMER",
        // Never settable through sign-up, social login or update-user requests.
        input: false,
      },
    },
  },
  plugins: EMAIL_CODE_LOGIN_ENABLED
    ? [
        emailOTP({
          otpLength: 6,
          expiresIn: 600,
          allowedAttempts: 3,
          storeOTP: "hashed",
          rateLimit: { window: 60, max: 3 },
          async sendVerificationOTP({ email, otp, type }) {
            if (type !== "sign-in") return;
            // Staff sign in with a password only; never mail a code that
            // could open the admin account.
            const user = await prisma.user.findUnique({
              where: { email: email.toLowerCase() },
              select: { role: true },
            });
            if (user?.role === "ADMIN") return;
            if (!EMAIL_DELIVERY_CONFIGURED) {
              console.log(`[dev] sign-in code for ${email}: ${otp}`);
              return;
            }
            await sendEmail(
              email,
              `Your ${BUSINESS_NAME} sign-in code`,
              `Your sign-in code is ${otp}. It expires in 10 minutes. If you did not ask for it, you can ignore this email.`,
              renderEmail(
                {
                  preheader: `Your sign-in code is ${otp}`,
                  heading: "Sign in to Prime Axus",
                  paragraphs: [
                    "Enter this code in the window where you started signing in:",
                  ],
                  code: otp,
                  footnote:
                    "The code expires in 10 minutes. If you did not ask for it, you can ignore this email.",
                },
                process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.primeaxus.com",
              ),
            );
          },
        }),
      ]
    : [],
});
