# angebot-pdf Edge Function

Accepts `{ angebot_id }` in the POST body.
Fetches the quote + positionen + betrieb + kunde from Supabase.
Renders a PDF in Leistungsverzeichnis format.
Uploads the result to the `angebot-pdfs` bucket at `{betrieb_id}/{angebot_id}.pdf`.
Updates `angebote.pdf_storage_path` with the uploaded path.
