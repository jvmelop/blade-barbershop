import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { ErrorFilter } from './error.filter'

async function bootstrap() {
  const frontendOrigins = process.env.FRONTEND_URL?.split(',').map((origin) => origin.trim()) ?? [
    'http://localhost:3000',
  ]
  const app = await NestFactory.create(AppModule, { cors: { origin: frontendOrigins } })
  app.useGlobalFilters(new ErrorFilter())
  await app.listen(Number(process.env.PORT ?? 3001))
}
bootstrap()
