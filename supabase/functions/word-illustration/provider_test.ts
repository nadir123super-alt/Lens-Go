import { Buffer } from 'node:buffer';
// @deno-types="npm:@types/pngjs@6.0.5"
import { PNG } from 'npm:pngjs@7.0.0';
import { createImageProvider } from './provider.ts';
import { isPixelSprite } from '../../../shared/wordIllustration.ts';

// Executes the production provider under Deno, with no network permissions/real keys.
Deno.test('ModelScope submit, poll and PNG decode work in the actual Deno runtime', async () => {
  const original = globalThis.fetch;
  const calls: string[] = [];
  const size = 1024;
  const image = new PNG({ width: size, height: size });
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    image.data.set(x >= 220 && x < 800 && y >= 220 && y < 800 ? [69, 138, 117, 255] : [255, 254, 248, 255], (y * size + x) * 4);
  }
  const check = (value: unknown, message: string) => { if (!value) throw new Error(message); };
  globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith('/chat/completions')) return Promise.resolve(Response.json({ choices: [{ message: { content: '{"drawable":true,"subject":"a single bottle cap","label":"瓶盖"}' } }] }));
    if (url.endsWith('/images/generations')) {
      check(new Headers(init?.headers).get('X-ModelScope-Async-Mode') === 'true', 'missing async header');
      return Promise.resolve(Response.json({ task_id: 'deno-test-task' }));
    }
    if (url.includes('/tasks/')) {
      check(new Headers(init?.headers).get('X-ModelScope-Task-Type') === 'image_generation', 'missing task header');
      return Promise.resolve(Response.json({ task_status: 'SUCCEED', output_images: ['https://fixture.oss-cn-hangzhou.aliyuncs.com/image.png'] }));
    }
    check(!new Headers(init?.headers).has('Authorization'), 'token leaked to image host');
    return Promise.resolve(new Response(new Uint8Array(Buffer.from(PNG.sync.write(image)))));
  }) as typeof fetch;
  try {
    const generate = createImageProvider({ key: 'not-a-real-key', classifierModel: 'test', imageModel: 'test' });
    const input = { word: 'bottle cap', translation: '瓶盖' };
    const submit = await generate(input, 'fixture-user');
    if (submit.status !== 'pending') throw new Error('expected task');
    const result = await generate(input, 'fixture-user', submit.task);
    if (result.status !== 'ready' || !isPixelSprite(result.sprite)) throw new Error('expected validated 48x48 sprite');
    check(calls.length === 4, 'expected classify, submit, poll, download');
  } finally { globalThis.fetch = original; }
});
