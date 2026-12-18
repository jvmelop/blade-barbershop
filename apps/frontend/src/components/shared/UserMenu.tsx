'use client'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { User } from '@barbers-blade/core'
import Image from 'next/image'
import useUser from '@/data/hooks/useUser'
import { useRouter } from 'next/navigation'

export interface MenuUserProps {
  user: User
}

export default function UserMenu(props: MenuUserProps) {
  const { signOut, user } = useUser()
  const router = useRouter()

  return props.user ? (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <div className="flex gap-2 items-center">
          <div className="flex flex-col items-end">
            <span className="text-lg font-bold leading-5">{props.user.name}</span>
            <span className="text-xs text-zinc-400">{props.user.email}</span>
          </div>
          <div className="flex justify-center items-center rounded-full overflow-hidden w-10 h-10 p-1 bg-zinc-700">
            <Image src="/avatar.png" width={40} height={40} alt={props.user.name} />
          </div>
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => router.push('/schedule')}>
          {user?.isBarber ? 'Barber Schedules' : 'User Schedules'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={signOut}>Sign Out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : null
}
