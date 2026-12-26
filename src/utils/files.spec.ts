import { expect, it } from 'vitest'
import {
  adminFileContentPath,
  fileExtension,
  formatFileSize,
  previewKind,
  validateUploadFile,
  visibilityLabel,
} from './files'

it('classifies preview kinds and formats library metadata', () => {
  expect(fileExtension('Guide.HTML')).toBe('html')
  expect(previewKind('png')).toBe('image')
  expect(previewKind('svg')).toBe('image')
  expect(previewKind('webm')).toBe('video')
  expect(previewKind('mp4')).toBe('video')
  expect(previewKind('vue')).toBe('text')
  expect(previewKind('md')).toBe('markdown')
  expect(previewKind('txt')).toBe('text')
  expect(previewKind('html')).toBe('html')
  expect(previewKind('pdf')).toBe('pdf')
  expect(previewKind('zip')).toBe('download')
  expect(formatFileSize(512)).toBe('512 B')
  expect(formatFileSize(2048)).toBe('2.0 KB')
  expect(visibilityLabel('PUBLIC')).toBe('公开')
  expect(visibilityLabel('HIDDEN')).toBe('隐藏')
  expect(adminFileContentPath(12)).toBe('/api/v1/admin/files/12/content')
})

it('rejects unsupported, empty and oversized uploads before calling the API', () => {
  expect(validateUploadFile(new File(['hello'], 'note.txt', { type: 'text/plain' }))).toBeNull()
  expect(validateUploadFile(new File(['<template/>'], 'demo.vue'))).toBeNull()
  expect(
    validateUploadFile(new File([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3])], 'clip.webm')),
  ).toBeNull()
  expect(validateUploadFile(new File([new Uint8Array([0, 0, 0, 0x18])], 'clip.mp4'))).toBeNull()
  expect(validateUploadFile(new File(['MZ'], 'evil.exe'))).toBe('不支持的文件类型: exe')
  expect(validateUploadFile(new File([], 'empty.md'))).toBe('不能上传空文件')
  expect(validateUploadFile(new File([new Uint8Array(20 * 1024 * 1024 + 1)], 'big.pdf'))).toBe(
    '文件超过大小限制',
  )
})
