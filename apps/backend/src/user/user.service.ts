import { Injectable } from '@nestjs/common'
import { User } from '@barbers-blade/core'
import { PrismaService } from 'src/db/prisma.service'

@Injectable()
export class UserService {
  constructor(private readonly prismaService: PrismaService) {}

  async save(user: User): Promise<void> {
    await this.prismaService.user.create({
      data: { name: user.name, email: user.email, phone: user.phone!, password: user.password!, isBarber: false },
    })
  }

  async searchByEmail(email: string): Promise<User | null> {
    const user: User | null = await this.prismaService.user.findUnique({
      where: { email },
    })
    return user
  }
}
