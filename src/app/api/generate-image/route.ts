import { NextRequest, NextResponse } from 'next/server';
import type { ImageProviderMode } from '@/types/dnd';

interface GenerateImageBody {
  prompt: string;
  aspectRatio?: '16:9' | '3:4';
  imageProvider: ImageProviderMode;
  apiKey?: string;
  model?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateImageBody;
    const { prompt, aspectRatio = '16:9', imageProvider, apiKey, model } = body;

    if (!prompt || !prompt.trim()) {
      return NextResponse.json({ error: '缺少画面描述提示词' }, { status: 400 });
    }
    if (!imageProvider || imageProvider === 'preset') {
      return NextResponse.json({ error: '当前使用的是内置精选插画库' }, { status: 400 });
    }
    if (!apiKey || !apiKey.trim()) {
      return NextResponse.json({ error: '请先在设置中填写用于动态生图的 API Key' }, { status: 400 });
    }

    const styledPrompt = `${prompt.trim()}. Painterly dark fantasy tabletop RPG illustration, rich oil painting brushwork, dramatic candlelit atmosphere, antique gold and shadow palette, no text, no watermark.`;

    if (imageProvider === 'openai') {
      const targetModel = (model || 'dall-e-3').trim();
      const size = aspectRatio === '3:4' ? '1024x1792' : '1792x1024';

      const res = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: targetModel,
          prompt: styledPrompt,
          n: 1,
          size: targetModel === 'gpt-image-1' ? '1024x1024' : size,
          ...(targetModel === 'dall-e-3' ? { response_format: 'b64_json' } : {}),
        }),
        signal: AbortSignal.timeout(60000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        return NextResponse.json(
          { error: `OpenAI 生图接口错误 (${res.status})：${errText.slice(0, 200)}` },
          { status: 502 }
        );
      }

      const json = (await res.json()) as {
        data?: Array<{ b64_json?: string; url?: string }>;
      };
      const first = json.data?.[0];
      if (first?.b64_json) {
        return NextResponse.json({
          imageUrl: `data:image/png;base64,${first.b64_json}`,
        });
      }
      if (first?.url) {
        return NextResponse.json({ imageUrl: first.url });
      }
      return NextResponse.json({ error: '未收到生图结果' }, { status: 502 });
    }

    if (imageProvider === 'gemini') {
      const targetModel = (model || 'imagen-3.0-generate-002').replace(/^models\//, '').trim();
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:predict`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey.trim(),
        },
        body: JSON.stringify({
          instances: [{ prompt: styledPrompt }],
          parameters: {
            sampleCount: 1,
            aspectRatio: aspectRatio === '3:4' ? '3:4' : '16:9',
          },
        }),
        signal: AbortSignal.timeout(60000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        return NextResponse.json(
          { error: `Gemini 生图接口错误 (${res.status})：${errText.slice(0, 200)}` },
          { status: 502 }
        );
      }

      const json = (await res.json()) as {
        predictions?: Array<{ bytesBase64Encoded?: string; mimeType?: string }>;
      };
      const pred = json.predictions?.[0];
      if (pred?.bytesBase64Encoded) {
        const mime = pred.mimeType || 'image/jpeg';
        return NextResponse.json({
          imageUrl: `data:${mime};base64,${pred.bytesBase64Encoded}`,
        });
      }
      return NextResponse.json({ error: '未收到 Gemini 生图结果' }, { status: 502 });
    }

    return NextResponse.json({ error: '不支持的生图引擎类型' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '动态生图请求失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
