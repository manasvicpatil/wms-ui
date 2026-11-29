import { Avatar } from '@mui/material'
import type { User } from '../types'

const roleColor = { admin: '#0a0a0b', auditor: '#5b5bf0', technician: '#71717a' } as const

export function initialsOf(user: Pick<User, 'username' | 'first_name' | 'last_name'>): string {
  if (user.first_name || user.last_name) return `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.toUpperCase()
  return user.username.replace(/^demo_/, '').slice(0, 2).toUpperCase()
}

export default function UserAvatar({ user, size = 30 }: { user: User; size?: number }) {
  return (
    <Avatar
      src={user.avatar || undefined}
      alt=""
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        fontWeight: 700,
        bgcolor: roleColor[user.role],
        border: '2px solid rgba(255,255,255,0.9)',
        boxShadow: '0 1px 3px rgba(10,10,11,0.15)',
      }}
    >
      {initialsOf(user)}
    </Avatar>
  )
}
