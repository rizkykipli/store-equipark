import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'GEMINI_API_KEY belum dikonfigurasi di .env' }, { status: 500 });
  }

  try {
    const { prompt, image } = await req.json();
    if (!image || typeof image !== 'string') {
      return NextResponse.json({ error: 'Gambar ruangan wajib dikirim' }, { status: 400 });
    }

    const match = image.match(/^data:([^;]+);base64,(.+)$/);
    const mimeType = match ? match[1] : 'image/jpeg';
    const base64Data = match ? match[2] : image;

    const systemPrompt =
      'Anda adalah desainer smart home BARDI untuk toko Equipark di Indonesia. ' +
      'Analisis foto ruangan yang diberikan dan berikan rekomendasi produk smart home BARDI yang cocok (lampu, sakelar, kamera indoor, smart plug, tirai pintar, atau door lock) sesuai budget dan prioritas pelanggan. Jawab ringkas dalam bahasa Indonesia.';

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: `${systemPrompt}\n\nPermintaan pelanggan: ${prompt || ''}` },
                { inlineData: { mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ['TEXT', 'IMAGE'],
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json({ error: `Gemini API error: ${errText}` }, { status: 502 });
    }

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts ?? [];
    const textPart = parts.find((p: any) => p.text)?.text ?? 'Rekomendasi selesai dibuat.';
    const imgPart = parts.find((p: any) => p.inlineData);
    const generatedImage = imgPart
      ? `data:${imgPart.inlineData.mimeType};base64,${imgPart.inlineData.data}`
      : null;

    return NextResponse.json({ text: textPart, image: generatedImage });
  } catch (err) {
    return NextResponse.json({ error: 'Gagal memproses permintaan AI' }, { status: 500 });
  }
}
