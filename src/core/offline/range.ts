/**
 * Cuts the part out of a file that a browser asks for. Safari plays sound only when it gets exactly
 * the bytes it wanted, and a saved file is always whole.
 */
export async function partOf(whole: Response, range: string): Promise<Response> {
  const bytes = await whole.arrayBuffer();
  const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(range) ?? [];
  if (!first && !last) return new Response(bytes, { headers: whole.headers });

  const size = bytes.byteLength;
  // "bytes=-500" means the last 500 bytes.
  const start = first ? Number(first) : Math.max(0, size - Number(last));
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${String(size)}` },
    });

  const headers = new Headers(whole.headers);
  headers.set('Content-Range', `bytes ${String(start)}-${String(end)}/${String(size)}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}
