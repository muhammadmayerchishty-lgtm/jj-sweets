1. Stack: Vite + vanilla TypeScript + plain CSS. Runtime dependency: three (one pinned version) ONLY. devDependencies: vite, typescript, @types/three. No react-three-fiber, GSAP or Lenis (write tiny local tween and smooth-scroll utilities). "engines":{"node":">=20"}.
2. Scripts: "dev":"vite","build":"vite build" (never tsc inside build),"preview":"vite preview","typecheck":"tsc --noEmit","prebuild":"node scripts/check-assets.mjs" (warn only, exit 0).
3. Vercel: vite base "/", outDir "dist". vercel.json: {"framework":"vite","buildCommand":"npm run build","outputDirectory":"dist","rewrites":[{"source":"/((?!api/).*)","destination":"/index.html"}]}. Routing uses the URL hash (#/menu), so refresh never 404s.
4. Assets: only local files under /public, referenced "/images/..." in lowercase-hyphen names. No external image URLs (Google Fonts links are allowed), no base64 except the inline favicon. A missing or failed asset must NEVER break layout or build; always fall back to a procedural version.
5. Env: optional VITE_ variables via one helper env(name, fallback) that never throws. Secrets never use the VITE_ prefix.
6. Resilience: every module initialises inside try/catch; localStorage/sessionStorage access is wrapped; WebGL failure -> a 2D fallback; one failing feature must never blank the page.
7. Motion: animate transform/opacity only; pause rAF and rendering when the tab is hidden or the stage is off-screen; honour prefers-reduced-motion; dispose three.js geometries, materials, textures on teardown.
8. Money is "Rs. 4,380". No real payment or card data is ever collected. Demo labels stay visible where relevant.
9. Edit minimally; keep earlier public APIs stable; .gitignore only node_modules, dist, .env (never /public).
