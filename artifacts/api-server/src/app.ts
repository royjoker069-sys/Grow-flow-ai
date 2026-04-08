import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware, getAuth } from "@clerk/express";
import rateLimit from "express-rate-limit";
import { CLERK_PROXY_PATH, clerkProxyMiddleware } from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.set("trust proxy", 1);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

app.use(cors({ credentials: true, origin: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(clerkMiddleware());

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please slow down and try again." },
  skip: (req) => req.path.startsWith(CLERK_PROXY_PATH),
});

const aiGenerationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: any) => {
    try {
      const auth = getAuth(req);
      const userId = auth?.sessionClaims?.userId || auth?.userId;
      if (userId) return `user:${userId}`;
    } catch {}
    return "unauthenticated";
  },
  validate: { trustProxy: false },
  skip: (req) => !getAuth(req as any)?.userId,
  message: { error: "Too many generation requests. Please wait a few minutes before trying again." },
});

app.use("/api", generalLimiter);
app.use("/api/content/generate", aiGenerationLimiter);
app.use("/api/content/variations", aiGenerationLimiter);
app.use("/api/ideas/generate", aiGenerationLimiter);
app.use("/api/strategy/generate", aiGenerationLimiter);
app.use("/api/hooks/generate", aiGenerationLimiter);
app.use("/api/trends/generate", aiGenerationLimiter);
app.use("/api/content/analyze", aiGenerationLimiter);

app.use("/api", router);

export default app;
