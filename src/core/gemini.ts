export async function gemini(prompt: string, key: string, model: string): Promise<string> {
  const call = async () => {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, topP: 0.9 } }),
    })
    if (!r.ok) throw new Error(`Gemini ${r.status}: ${await r.text()}`)
    const j = await r.json()
    return (j.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('')
  }
  try { return await call() } catch { return await call() } // plan: retry once, then surface the error
}
