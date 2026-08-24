export interface FileItem {
  id: number
  name: string
  type: string
  size: string
  owner: string
  department: string
  uploadedAt: string
  modifiedAt: string
  version: string
  ocrStatus: string
  tags: string[]
  favorite: boolean
  shared: boolean
  archived: boolean
  previewText: string
}

export interface FolderItem {
  id: number
  name: string
  fileCount: number
  modifiedAt: string
  owner: string
  department: string
  favorite: boolean
  shared: boolean
}

export interface UploadItem {
  id: number
  name: string
  progress: number
  status: 'uploading' | 'queued' | 'complete' | 'failed'
}
