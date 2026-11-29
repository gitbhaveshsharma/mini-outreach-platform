'use client';

const EMAIL_DOCUMENT = (body: string) => `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:;" />
    <base target="_blank" />
    <style>
      html { color: #1e293b; font-family: ui-sans-serif, system-ui, sans-serif; font-size: 14px; }
      body { margin: 0; overflow-wrap: anywhere; white-space: pre-wrap; }
      blockquote { border-left: 2px solid #cbd5e1; color: #475569; margin: 12px 0; padding-left: 12px; }
      a { color: #2563eb; }
      img { display: none; }
    </style>
  </head>
  <body>${body}</body>
</html>`;

export function EmailBodyPreview({ body }: { body: string }) {
  return (
    <iframe
      title="Email message content"
      sandbox=""
      srcDoc={EMAIL_DOCUMENT(body)}
      className="h-80 w-full rounded-lg border border-slate-100 bg-slate-50"
    />
  );
}
