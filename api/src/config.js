const env = process.env;

export const config = {
  port: Number(env.PORT || 8080),
  databaseUrl: env.DATABASE_URL || 'postgres://postgres@localhost:5433/fr_test',
  sessionDays: Number(env.SESSION_DAYS || 30),
  corsOrigins: (env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
  adminEmail: env.ADMIN_EMAIL || '',
  adminPassword: env.ADMIN_PASSWORD || '',
  adminName: env.ADMIN_NAME || 'Administrator',
  pmtilesUrl: env.PMTILES_URL || '',
  maptilerKey: env.MAPTILER_KEY || '',
  terrainUrl: env.TERRAIN_TILES_URL || 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  production: env.NODE_ENV === 'production'
};
