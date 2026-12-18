import { Schedule, GetBusyTimes, User } from '@barbers-blade/core'
import { Body, Controller, Delete, Get, HttpException, Param, Post } from '@nestjs/common'
import { SchedulingService } from './scheduling.service'
import { LoggedInUser } from 'src/user/user.decorator'

@Controller('scheduling')
export class SchedulingController {
  constructor(private readonly service: SchedulingService) {}

  @Post()
  create(@Body() scheduling: Schedule, @LoggedInUser() loggedInUser: User) {
    if (!scheduling?.user || scheduling.user.id !== loggedInUser.id) {
      throw new HttpException('Unauthorized action, you can only create schedules for yourself', 401)
    }
    return this.service.create(scheduling)
  }

  @Get(':email')
  searchByEmail(@Param('email') email: string, @LoggedInUser() user: User) {
    if (email !== user.email) throw new HttpException('Forbidden', 403)
    return this.service.searchByEmail(email)
  }

  @Get('busy-times/:professional/:date')
  searchBusyTimesByProfessionalAndDate(@Param('professional') professional: string, @Param('date') dateParam: string) {
    const useCase = new GetBusyTimes(this.service)
    return useCase.execute(+professional, new Date(dateParam))
  }

  @Get('professional/:professional/:date')
  searchByProfessionalAndDate(@Param('professional') professional: string, @Param('date') dateParam: string, @LoggedInUser() user: User) {
    if (!user.isBarber || user.professionalId !== +professional) throw new HttpException('Forbidden', 403)
    return this.service.searchByProfessionalAndDate(+professional, new Date(dateParam))
  }

  @Get('user/:user/:date')
  searchByUserAndDate(@Param('user') userId: string, @Param('date') dateParam: string, @LoggedInUser() user: User) {
    if (user.id !== +userId) throw new HttpException('Forbidden', 403)
    return this.service.searchByUserAndDate(+userId, new Date(dateParam))
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @LoggedInUser() loggedInUser: User) {
    const schedule = await this.service.searchById(+id)
    if (!schedule) throw new HttpException('Schedule not found', 404)
    if (schedule.user.id !== loggedInUser.id &&
        !(loggedInUser.isBarber && loggedInUser.professionalId === schedule.professional.id)) {
      throw new HttpException('Forbidden', 403)
    }

    await this.service.delete(+id)
  }
}
