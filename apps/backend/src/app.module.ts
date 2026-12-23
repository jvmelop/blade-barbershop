import { Module } from '@nestjs/common'
import { DbModule } from './db/db.module'
import { ServiceModule } from './service/service.module'
import { SchedulingModule } from './scheduling/scheduling.module'
import { ProfessionalModule } from './professional/professional.module'
import { UserModule } from './user/user.module'
import { HealthController } from './health/health.controller'

@Module({
  imports: [DbModule, ServiceModule, SchedulingModule, ProfessionalModule, UserModule],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
