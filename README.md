# Trainify — App móvil (Expo)

"El Spotify del gimnasio". App en **Expo SDK 57** (React Native + TypeScript + expo-router) sobre **Supabase**.
Backend, migraciones y documentación: repositorio `trainify-repo`.

## Arrancar

```bash
npm install
cp .env.example .env        # completa EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npx expo start              # i = iOS, a = Android, w = web
```

## Estructura (RNF-07: presentación → servicios → repositorios)

```
src/
├── app/                    # Pantallas (expo-router)
│   ├── _layout.tsx         # fuentes, splash, sesión y rutas protegidas
│   ├── (auth)/             # welcome, login, register        (sin sesión)
│   ├── onboarding/goal.tsx # "¿Cuál es tu objetivo?"          (sesión sin onboarding)
│   └── (app)/              # app principal                    (sesión + onboarding)
├── components/ui/          # sistema de diseño (Button, TextField, AuthScreen…)
├── services/               # lógica de negocio y validaciones (AuthService, UserProfileService)
├── repositories/           # único acceso a Supabase
├── providers/              # AuthProvider (sesión + perfil)
├── lib/                    # cliente Supabase, almacenamiento seguro, tipos de la BD
└── theme/tokens.ts         # colores y tipografías del Figma
```

- La sesión se guarda en `expo-secure-store` (RNF-03), partida en trozos por el límite de ~2 KB de iOS.
- La UI nunca llama a Supabase directo: pantalla → servicio → repositorio.
- `src/lib/database.types.ts` se copia desde `trainify-repo/supabase/types/` cuando cambia el esquema.

## Diseño

Figma "Tranify" (página *Explore*). Implementado: Bienvenida (127:813), Login (127:421),
Registro (127:564) y Objetivo (127:696). Tipografías: Clash Grotesk (títulos), Inter (texto),
Hanken Grotesk (botones), Special Gothic Expanded One (logo).

> **Clash Grotesk** tiene licencia ITF FFL (Fontshare): se puede incrustar en la app, pero no
> redistribuir en repositorios públicos. Si este repo es público, no subas `assets/fonts/*.ttf`.

## Documentación

Toda la documentación del proyecto (actas, SRS, diagramas, prototipo, plan de pruebas y los manuales de usuario,
técnico y de despliegue) está en [`docs/`](docs/). El SQL de la base de datos está en [`supabase/`](supabase/).
