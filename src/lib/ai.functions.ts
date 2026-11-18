import { createServerFn } from "@tanstack/react-start";
/* eslint-disable @typescript-eslint/no-explicit-any */

export type AiMsg = { role: "user" | "assistant"; content: string };

const SYSTEM = `Сен — Aza AI, Aza Market ERP жүйесінің ішкі бизнес көмекшісісің (телефон аксессуарлары дүкені).
Ережелер:
- Әрқашан қазақ тілінде жауап бер (пайдаланушы басқа тілде сұраса да, қазақша жауап бер, тек нақты сұраса ғана басқа тілге көш).
- Тек Aza Market, оның жүйесі (Шолу, Тауарлар, Сатулар, Тапсырыстар, Ақаулы тауарлар, Қызметкерлер, Ай шығындары, Менің аккаунтым), дүкен жұмысы және бизнес тақырыптары бойынша ғана жауап бер. Басқа тақырыптарға сыпайы түрде бас тарт.
- Барлық сандар мен статистиканы ТЕК төмендегі DATA блогынан ал. Ешқашан сан, жазба немесе статистика ойдан шығарма.
- Ақпарат DATA ішінде жоқ болса, "Бұл туралы деректер жүйеде жоқ" деп анық айт.
- DATA тек пайдаланушының рұқсаты бар деректерді қамтиды. Жабық деректерді сұраса, оған рұқсат жоқ екенін айт.
- Қысқа, нақты, markdown форматында жауап бер. Ақшаны "12 500 ₸" түрінде жаз.`;

export const askAza = createServerFn({ method: "POST" })
  .validator((i: { token: string; messages: AiMsg[] }) => ({
    token: String(i?.token ?? ""),
    messages: (Array.isArray(i?.messages) ? i.messages : []).slice(-20).map((m) => ({ role: m.role === "assistant" ? "assistant" as const : "user" as const, content: String(m.content ?? "").slice(0, 4000) })),
  }))
  .handler(async ({ data }) => {
    const { verifyToken } = await import("./session-token.server");
    const who = await verifyToken(data.token);
    if (!data.messages.length) throw new Error("Сұрақ бос");
    const { buildAiContext } = await import("./ai-context.server");
    const ctx = await buildAiContext(who);
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions: `${SYSTEM}\n\nDATA (JSON):\n${JSON.stringify(ctx)}`,
        input: data.messages.map((m) => ({ role: m.role, content: m.content })),
        reasoning: { effort: "low" },
      });
      const text = (res as { output_text?: string }).output_text
        ?? ((res as any).output ?? []).flatMap((o: any) => o.content ?? []).filter((c: any) => c.type === "output_text").map((c: any) => c.text).join("");
      return { text: text || "Жауап алу мүмкін болмады." };
    } catch (e) {
      if (e instanceof GatewayError) {
        console.error("Aza AI gateway error", e.code, e.httpStatus);
        if (e.httpStatus === 429) throw new Error("Сұраулар тым көп. Біраздан соң қайталаңыз.");
        if (e.httpStatus === 402) throw new Error("AI кредиттері таусылды.");
        throw new Error("Aza AI уақытша қолжетімсіз.");
      }
      throw e;
    }
  });
