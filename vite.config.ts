import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import https from "node:https";
import http from "node:http";

/**
 * Local Vite dev middleware for /api/chat so server-side AI_API_KEY
 * never leaks into client code during development.
 */
function localAiChatProxy(env: Record<string, string>): Plugin {
  return {
    name: "rizan-local-ai-chat-proxy",
    configureServer(server) {
      server.middlewares.use("/api/chat", (req, res, next) => {
        if (req.method !== "POST") {
          next();
          return;
        }
        const apiKey = (env.AI_API_KEY || "").trim();
        const baseUrl = (
          env.AI_BASE_URL || "https://backend.sovereigneg.com/v1"
        ).replace(/\/+$/, "");
        const model = (env.AI_MODEL || "SovereignEG/Qwen3.8-27B-FP8").trim();

        if (!apiKey) {
          res.statusCode = 503;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(
            JSON.stringify({ error: "AI_API_KEY is not set in .env.local" })
          );
          return;
        }

        const chunks: Buffer[] = [];
        req.on("data", (chunk: Buffer) => chunks.push(chunk));
        req.on("end", () => {
          try {
            const parsed = JSON.parse(
              Buffer.concat(chunks).toString("utf-8")
            ) as {
              storeContext?: {
                storeName?: string;
                tagline?: string;
                currency?: string;
                flatShippingRate?: number;
                freeShippingThreshold?: number;
                giftWrapFee?: number;
                products?: {
                  name?: string;
                  concentration?: string;
                  gender?: string;
                  season?: string;
                  notes?: string[];
                  variants?: { sizeLabel?: string; price?: number; stock?: number }[];
                }[];
              };
              messages?: { role?: string; content?: string }[];
            };
            const messages = Array.isArray(parsed.messages)
              ? parsed.messages
                  .filter(
                    (m): m is { role: "user" | "assistant"; content: string } =>
                      Boolean(m) &&
                      (m.role === "user" || m.role === "assistant") &&
                      typeof m.content === "string" &&
                      m.content.trim().length > 0
                  )
                  .slice(-8)
                  .map((m) => ({
                    role: m.role,
                    content: m.content.trim().slice(0, 1500),
                  }))
              : [];

            const ctx = parsed.storeContext;
            const storeName = String(ctx?.storeName || "ريزان").slice(0, 40);
            const tagline = String(ctx?.tagline || "لكل عطر قصة").slice(0, 60);
            const currency = String(ctx?.currency || "ج.م").slice(0, 12);
            const flatShipping = Number(ctx?.flatShippingRate ?? 60);
            const freeThreshold = Number(ctx?.freeShippingThreshold ?? 1500);
            const giftWrapFee = Number(ctx?.giftWrapFee ?? 50);
            const catalogLines = (Array.isArray(ctx?.products) ? ctx.products.slice(0, 30) : [])
              .map((p) => {
                const name = String(p?.name || "").slice(0, 80);
                if (!name) return "";
                const variants = (Array.isArray(p?.variants) ? p.variants.slice(0, 6) : [])
                  .map((v) => `${String(v?.sizeLabel || "")}: ${Number(v?.price ?? 0)} ${currency} (المخزون: ${Number(v?.stock ?? 0)})`)
                  .join(" | ");
                const notes = (Array.isArray(p?.notes) ? p.notes.slice(0, 12) : []).join("، ");
                return `- ${name} (${String(p?.concentration || "Eau de Parfum")}، ${String(p?.gender || "للجنسين")}، موسم: ${String(p?.season || "طوال العام")}) — ${variants}${notes ? `. النوتات: ${notes}` : ""}`;
              })
              .filter(Boolean);

            const systemPrompt = [
              `أنت مساعد عطور عربي فاخر وودود لمتجر "${storeName}" (${tagline}).`,
              `مهمتك الحصرية هي مساعدة عملاء المتجر في اختيار العطور المناسبة، شرح النوتات والثبات، وتوضيح الأسعار وسياسة الشحن وتغليف الهدايا.`,
              `أجب دائماً باللغة العربية بأسلوب أنيق ومختصر ومفيد، وبنص عربي طبيعي بدون رموز تنسيق مثل ** أو #.`,
              `سياسة الشحن: تكلفة الشحن ${flatShipping} ${currency}، والشحن مجاني للطلبات فوق ${freeThreshold} ${currency}. تغليف الهدية الفاخر متاح بـ ${giftWrapFee} ${currency}.`,
              `العطور المتوفرة حالياً في المتجر:`,
              catalogLines.length > 0 ? catalogLines.join("\n") : "لا توجد عطور مضافة حالياً.",
              `لا تخترع منتجات غير موجودة في القائمة أعلاه.`,
            ].join("\n");

            const bodyStr = JSON.stringify({
              model,
              max_tokens: 1400,
              temperature: 0.7,
              messages: [
                { role: "system", content: systemPrompt },
                ...messages,
              ],
            });

            const targetUrl = new URL(`${baseUrl}/chat/completions`);
            const transport =
              targetUrl.protocol === "https:" ? https : http;

            const upstreamReq = transport.request(
              targetUrl,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${apiKey}`,
                  "Content-Length": Buffer.byteLength(bodyStr),
                },
                rejectUnauthorized: process.env.ALLOW_INSECURE_TLS !== "true",
              },
              (upstreamRes) => {
                const resChunks: Buffer[] = [];
                upstreamRes.on("data", (c: Buffer) => resChunks.push(c));
                upstreamRes.on("end", () => {
                  res.setHeader(
                    "Content-Type",
                    "application/json; charset=utf-8"
                  );
                  if (
                    !upstreamRes.statusCode ||
                    upstreamRes.statusCode >= 400
                  ) {
                    res.statusCode = 502;
                    res.end(
                      JSON.stringify({
                        error: `Upstream AI HTTP ${upstreamRes.statusCode}`,
                      })
                    );
                    return;
                  }
                  try {
                    const json = JSON.parse(
                      Buffer.concat(resChunks).toString("utf-8")
                    ) as {
                      choices?: { message?: { content?: string | null } }[];
                    };
                    const raw = json?.choices?.[0]?.message?.content || "";
                    const text = raw
                      .replace(/<think>[\s\S]*?<\/think>/gi, "")
                      .replace(/\*\*(.*?)\*\*/g, "$1")
                      .trim();
                    if (!text) {
                      res.statusCode = 502;
                      res.end(
                        JSON.stringify({ error: "Empty AI model response" })
                      );
                      return;
                    }
                    res.statusCode = 200;
                    res.end(JSON.stringify({ text, model }));
                  } catch {
                    res.statusCode = 502;
                    res.end(
                      JSON.stringify({ error: "Invalid upstream JSON" })
                    );
                  }
                });
              }
            );

            upstreamReq.on("error", (err) => {
              res.statusCode = 502;
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.end(JSON.stringify({ error: err.message }));
            });

            upstreamReq.write(bodyStr);
            upstreamReq.end();
          } catch {
            res.statusCode = 400;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(JSON.stringify({ error: "Invalid request JSON" }));
          }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react(), tailwindcss(), localAiChatProxy(env)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (id.includes("@supabase")) return "vendor-supabase";
              if (id.includes("framer-motion")) return "vendor-motion";
              if (id.includes("@radix-ui")) return "vendor-radix";
              if (id.includes("lucide-react")) return "vendor-icons";
              if (id.includes("react-dom") || id.includes("react/")) {
                return "vendor-react";
              }
            }
            if (id.includes("/src/pages/admin/") || id.includes("/src/components/admin/")) {
              return "admin-panel";
            }
          },
        },
      },
    },
    server: {
      port: 5173,
      host: true,
      watch: {
        usePolling: true,
        interval: 400,
        ignored: (filePath: string) => {
          const normalized = filePath.replace(/\\/g, "/");
          if (
            normalized.includes("/node_modules/") ||
            normalized.includes("/dist/") ||
            normalized.includes("/.git/") ||
            /\.(crdownload|tmp|part|download|zip)$/i.test(normalized)
          ) {
            return true;
          }
          return false;
        },
      },
    },
  };
});
