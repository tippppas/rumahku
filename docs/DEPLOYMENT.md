# Vercel Deployment

## Web Admin (Next.js)

### First Deploy
```bash
cd apps/web-admin
npm install -g vercel

# Login with alexander.tiopan@satu.energy
vercel login

# Link project
vercel link

# Add environment variables
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY

# Deploy preview
vercel deploy

# Deploy production
vercel deploy --prod
```

### vercel.json (already configured in apps/web-admin)
```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "outputDirectory": ".next"
}
```

### GitHub Auto-Deploy
1. Push code to GitHub
2. In Vercel Dashboard → Add New Project → Import from GitHub
3. Set Root Directory to `apps/web-admin`
4. Add env vars
5. Deploy

## Mobile App (Expo / EAS)

### Prerequisites
```bash
npm install -g eas-cli
eas login   # Use your Expo account
```

### Configure eas.json (already in apps/mobile-tenant)

### Android APK (Preview)
```bash
cd apps/mobile-tenant
eas build -p android --profile preview
```

### Android AAB (Production)
```bash
eas build -p android --profile production
```

### iOS (Requires Apple Developer Account)
```bash
eas build -p ios --profile preview    # IPA for TestFlight
eas build -p ios --profile production # App Store
```

### Submit to Stores
```bash
eas submit -p android  # Google Play
eas submit -p ios      # App Store
```

### Bundle IDs
- Android: `com.rumahku.tenant`
- iOS: `com.rumahku.tenant`
