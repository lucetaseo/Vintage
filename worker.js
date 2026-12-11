// Cloudflare Worker
// - 사이트 화면(public 폴더)은 그대로 제공
// - 매일 한 번(아래 wrangler.jsonc 의 triggers.crons) Supabase 에 가벼운 요청을 보내
//   무료 플랜의 "1주일 미사용 시 일시정지"를 막음 (Pro 플랜으로 바꾸면 필요 없음)
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(keepAlive(env));
  },
};

async function keepAlive(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    console.log('[keep-alive] SUPABASE_URL / SUPABASE_ANON_KEY 설정이 없습니다');
    return;
  }
  // DB 를 실제로 한 번 조회하는 공개 함수 (관리자 존재 여부 확인) — 데이터는 바뀌지 않음
  const url = `${env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/needs_setup`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { apikey: env.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: '{}',
      });
      console.log(`[keep-alive] ${new Date().toISOString()} → HTTP ${res.status}`);
      if (res.ok) return;
    } catch (e) {
      console.log(`[keep-alive] 실패 (${attempt}/3): ${e}`);
    }
    await new Promise((r) => setTimeout(r, 5000 * attempt));
  }
}
