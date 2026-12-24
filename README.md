# Studio

App di studio con account personali. Vite + React, database e accessi su Supabase, pubblicata su Vercel.

    npm install
    cp .env.example .env.local   # URL e chiave pubblica del progetto Supabase
    npm run dev

- `supabase/migrations`: tabelle e regole di accesso ai dati.
- `supabase/functions/accesso`: accesso e recupero password partendo dallo username.
