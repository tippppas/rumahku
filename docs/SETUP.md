# Rumahku — Setup Guide

## Prerequisites
- Node.js >= 18
- npm >= 9
- Expo CLI: `npm install -g expo-cli`
- EAS CLI: `npm install -g eas-cli`

## Repository Structure
```
rumahku/
  apps/
    web-admin/        Next.js 16 admin dashboard
    mobile-tenant/    Expo React Native app
  packages/
    shared/           Shared types & helpers
  supabase/
    migrations/       Full SQL schema
    seed/             Demo data
    policies/         RLS + Storage policies
  docs/               Documentation
```

## 1. Clone & Install
```bash
git clone https://github.com/alexandertiopan-png/rumahku.git
cd rumahku
npm install
```

## 2. Supabase Setup
See [SUPABASE.md](SUPABASE.md)

## 3. Web Admin
```bash
cd apps/web-admin
cp .env.example .env.local
# Edit .env.local with your Supabase credentials
npm run dev         # http://localhost:3000
npm run build       # Production build
```

## 4. Mobile App
```bash
cd apps/mobile-tenant
cp .env.example .env
# Edit .env with your Supabase credentials
npx expo install --fix
npx expo start
```

## 5. Vercel Deploy
See [DEPLOYMENT.md](DEPLOYMENT.md)
