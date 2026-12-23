import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { ErrorFilter } from './error.filter'

async function bootstrap() {
  validateProductionEnvironment()

  const frontendOrigins = process.env.FRONTEND_URL?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean) ?? ['http://localhost:3000']
  const app = await NestFactory.create(AppModule, { cors: { origin: frontendOrigins } })
  app.useGlobalFilters(new ErrorFilter())
  await app.listen(Number(process.env.PORT ?? 3001))
}

function validateProductionEnvironment() {
  if (process.env.NODE_ENV !== 'production') return

  const jwtSecret = process.env.JWT_SECRET
  if (!jwtSecret || jwtSecret.length < 32 || jwtSecret.startsWith('replace-with-')) {
    throw new Error('Production requires a unique JWT_SECRET with at least 32 characters.')
  }

  if (!process.env.FRONTEND_URL?.split(',').some((origin) => origin.trim())) {
    throw new Error('Production requires at least one allowed origin in FRONTEND_URL.')
  }
}

bootstrap()
