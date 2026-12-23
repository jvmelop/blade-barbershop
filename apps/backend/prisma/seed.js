const { PrismaClient } = require('@prisma/client')
const { services, professionals } = require('@barbers-blade/core')

const prisma = new PrismaClient()

async function seedDemoData() {
  await prisma.professional.createMany({
    data: professionals,
    skipDuplicates: true,
  })
  await prisma.service.createMany({ data: services, skipDuplicates: true })

  await prisma.user.createMany({
    data: [
      {
        name: 'Jhonny Blade',
        email: 'jhonny@barbersblade.app',
        // password is: #Senha123
        password: '$2b$10$9LQTRK3LRzIddKYW2C4MTelydFzk5Ys4JoROPajNqvYshhrn1PRa6',
        phone: '11999999999',
        isBarber: true,
        professionalId: 1,
      },
    ],
    skipDuplicates: true,
  })
}

seedDemoData()
  .catch((error) => {
    console.error('Failed to seed demo data:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
