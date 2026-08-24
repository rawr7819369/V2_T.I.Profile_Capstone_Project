import ProfileCard from '../../components/profile/ProfileCard'
import ActivityTimeline from '../../components/profile/ActivityTimeline'

const items = [
  { title: 'Profile updated', description: 'Leadership profile and contact details reviewed', time: '2h ago' },
  { title: 'Password changed', description: 'Recovery password rotated through secure admin workflow', time: '1d ago' },
  { title: 'New department created', description: 'College of Computer Studies department added to governance', time: '2d ago' },
  { title: 'User added', description: '12 new staff accounts provisioned for academic operations', time: '3d ago' },
  { title: 'Announcement published', description: 'Institutional update shared to all department leads', time: '4d ago' },
]

export default function AccountActivity() {
  return (
    <ProfileCard title="Account activity" subtitle="Executive activity timeline and governance events">
      <ActivityTimeline items={items} />
    </ProfileCard>
  )
}
