const categories: Record<string, readonly [indonesian: string, english: string]> = {
  course: ['Mata kuliah', 'Coursework'],
  organization: ['Organisasi mahasiswa', 'Student organisation'],
  committee: ['Kepanitiaan', 'Event committee'],
  research: ['Riset', 'Research'],
  competition: ['Kompetisi', 'Competition'],
  internship: ['Magang', 'Internship'],
  volunteer: ['Relawan', 'Volunteering'],
  personal: ['Proyek mandiri', 'Personal project'],
  development: ['Pengembangan', 'Development'],
  design: ['Desain', 'Design'],
  coordination: ['Koordinasi', 'Coordination'],
  writing: ['Penulisan dan dokumentasi', 'Writing and documentation'],
  operations: ['Operasional', 'Operations'],
  analysis: ['Analisis data', 'Data analysis'],
  communication: ['Komunikasi', 'Communications'],
  logistics: ['Logistik', 'Logistics'],
  other: ['Lainnya', 'Other'],
}

export function categoryLabel(value: string, language: 'id' | 'en'): string {
  const labels = Object.prototype.hasOwnProperty.call(categories, value) ? categories[value] : undefined
  return labels?.[language === 'id' ? 0 : 1] ?? value
}
