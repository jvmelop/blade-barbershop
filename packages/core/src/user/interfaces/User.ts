export default interface User {
  id?: number
  email: string
  name: string
  password?: string
  phone?: string
  isBarber?: boolean
  professionalId?: number | null
}
