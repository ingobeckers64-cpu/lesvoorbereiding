# Lesvoorbereiding AI

Productieklare webapp voor leerkrachten om lesvoorbereidingen te genereren met AI, gericht op PAV Mavo en PAV Nederlands.

## Architectuur

- **Frontend**: Next.js (React + TypeScript) met eenvoudige CSS.
- **Backend**: Next.js API routes in Node.js.
- **Database**: PostgreSQL via Prisma.
- **Auth**: Eenvoudige e-mail en wachtwoord login met JWT cookie.
- **AI**: OpenAI API server-side.
- **Bestanden**: Uploads worden opgeslagen op de server (map `uploads`).

## Lokaal draaien

```bash
npm install
npm run prisma:generate
npm run dev
```

## Environment variables

Maak een `.env` bestand aan met:

```
DATABASE_URL="postgresql://user:password@localhost:5432/lesvoorbereiding"
OPENAI_API_KEY="jouw-openai-key"
JWT_SECRET="vervang-dit"
```

## Database setup

```bash
npm run prisma:migrate
npm run seed
```

## Deploy stappen

1. Configureer een PostgreSQL database.
2. Zet de environment variables in je hosting platform.
3. Draai `npm run build` en `npm run start`.
4. Zorg dat de `uploads` map schrijfrechten heeft.

## Seed data

Basisdoelen voor PAV Mavo en PAV Nederlands worden toegevoegd via `npm run seed`.

## Gastmodus

Gastmodus slaat data op in de browser. Deze data kan verloren gaan bij het wissen van de browseropslag.
