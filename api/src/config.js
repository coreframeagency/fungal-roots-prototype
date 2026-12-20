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
  googleMapsKey: env.GOOGLE_MAPS_KEY || '',
  terrainUrl: env.TERRAIN_TILES_URL || 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  aiProvider: env.AI_PROVIDER || 'anthropic',
  aiKey: env.AI_API_KEY || '',
  aiModelReports: env.AI_MODEL_REPORTS || env.AI_MODEL || 'claude-haiku-5-5',
  aiModelVision: env.AI_MODEL_VISION || env.AI_MODEL || 'claude-sonnet-5-5',
  aiDailyPerUser: Number(env.AI_DAILY_PER_USER || 30),
  aiMonthlyTotal: Number(env.AI_MONTHLY_TOTAL || 3000),
  resendKey: env.RESEND_API_KEY || '',
  emailFrom: env.EMAIL_FROM || '',
  publicUrl: (env.PUBLIC_URL || '').replace(/\/$/, ''),
  production: env.NODE_ENV === 'production'
};
