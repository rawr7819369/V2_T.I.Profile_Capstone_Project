export interface ProfileFormValues {
  firstName: string
  middleName: string
  lastName: string
  gender: string
  birthdate: string
  position: string
  email: string
  mobileNumber: string
  telephone: string
}

export interface ProfileUser {
  fullName: string
  position: string
  department: string
  employeeId: string
  email: string
  status: string
  officeLocation: string
  birthdate: string
  gender: string
  joinedAt: string
  departmentHead: string
  role: string
  avatar: string
}

export interface ActivityStat {
  label: string
  value: string
  detail: string
}

export interface LoginEntry {
  date: string
  time: string
  device: string
  browser: string
  ip: string
  status: string
}
