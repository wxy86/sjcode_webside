export async function onRequest() {
  return new Response(JSON.stringify({ ok: false, message: 'API Not Found' }), {
    status: 404,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
