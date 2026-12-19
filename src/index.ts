interface Env {
  DB: D1Database;
}

const staticNames = [
  "Dia1.PNG", "Dia2.PNG", "Dia3.PNG", "Dia4.PNG", "Dia5.PNG",
  "Dia6.PNG", "Dia7.PNG", "Dia8.PNG", "Dia9.PNG", "Dia10.PNG",
  "Dia11.PNG", "Dia12.PNG"
];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
          "access-control-allow-headers": "content-type"
        }
      });
    }
    if (!url.pathname.startsWith("/api/")) {
      return new Response("Not Found", { status: 404 });
    }

    if (request.method === "POST" && url.pathname === "/api/slides/ensure") {
      await env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS slides (" +
        "id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'uploaded', " +
        "hidden INTEGER NOT NULL DEFAULT 0, url TEXT, storage_path TEXT, data_url TEXT)"
      ).run();
      return json({ ok: true });
    }

    if (request.method === "GET" && url.pathname === "/api/slides") {
      const settings = await env.DB.prepare(
        "SELECT id, hidden FROM slides WHERE kind = 'static'"
      ).all();
      const uploaded = await env.DB.prepare(
        "SELECT id, name, url, storage_path, data_url FROM slides WHERE kind = 'uploaded' ORDER BY rowid"
      ).all();
      const hidden = new Set((settings.results || []).filter((row: any) => row.hidden).map((row: any) => row.id));

      return json({
        staticSlides: staticNames
          .filter(name => !hidden.has("static:" + name))
          .map(name => ({ id: "static:" + name, name, src: "/" + name })),
        uploadedSlides: (uploaded.results || []).map((slide: any) => ({
          id: slide.id,
          name: slide.name,
          url: slide.url || slide.data_url,
          storagePath: slide.storage_path
        }))
      });
    }

    if (request.method === "PUT" && url.pathname.startsWith("/api/slides/static/")) {
      const name = decodeURIComponent(url.pathname.slice("/api/slides/static/".length));
      if (!staticNames.includes(name)) return json({ error: "Unknown slide" }, 404);
      const body = await request.json() as { hidden?: boolean };
      const id = "static:" + name;
      if (body.hidden) {
        await env.DB.prepare(
          "INSERT INTO slides (id, name, kind, hidden) VALUES (?, ?, 'static', 1) " +
          "ON CONFLICT(id) DO UPDATE SET hidden = 1"
        ).bind(id, name).run();
      } else {
        await env.DB.prepare("DELETE FROM slides WHERE id = ?").bind(id).run();
      }
      return json({ ok: true });
    }

    if (request.method === "POST" && url.pathname === "/api/slides/upload") {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File) || !file.type.startsWith("image/")) {
        return json({ error: "Kies alleen afbeeldingsbestanden." }, 400);
      }
      if (file.size > 900 * 1024) {
        return json({ error: "Afbeeldingen mogen maximaal 900 KB zijn." }, 413);
      }

      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 8192) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      }
      const dataUrl = "data:" + file.type + ";base64," + btoa(binary);
      const id = "uploaded:" + crypto.randomUUID();
      await env.DB.prepare(
        "INSERT INTO slides (id, name, kind, data_url) VALUES (?, ?, 'uploaded', ?)"
      ).bind(id, file.name, dataUrl).run();

      return json({ id, name: file.name, url: dataUrl });
    }

    if (request.method === "DELETE" && url.pathname.startsWith("/api/slides/uploaded/")) {
      const id = "uploaded:" + decodeURIComponent(url.pathname.slice("/api/slides/uploaded/".length));
      await env.DB.prepare("DELETE FROM slides WHERE id = ?").bind(id).run();
      return json({ ok: true });
    }

    return json({ error: "Not found" }, 404);
  }
} satisfies ExportedHandler<Env>;

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*"
    }
  });
}
