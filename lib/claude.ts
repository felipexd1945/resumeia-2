export interface Message {
  role: "user" | "assistant";
  content: any;
}

export async function callClaude(
  messages: Message[],
  tools?: any[],
  system?: string
): Promise<any> {
  const body: any = { messages, max_tokens: 4000 };
  if (system) body.system = system;
  if (tools && tools.length) body.tools = tools;

  const res = await fetch("/api/gemini", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e?.error?.message || e?.error || `HTTP ${res.status}`);
  }

  return res.json();
}

export function getText(data: any): string {
  return (data.content || [])
    .filter((b: any) => b.type === "text")
    .map((b: any) => b.text)
    .join("\n");
}
