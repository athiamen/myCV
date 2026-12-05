import { cv } from '../lib/cv'
import { asset } from '../lib/asset'
import type { PdfColors } from './CvPdf'

export const PDF_FILENAME = 'CV-Antoine-THIAMENY.pdf'

/** Builds the PDF from the CV data. The PDF library (~1 MB) is loaded on demand. */
export async function generateCvPdf(colors: PdfColors): Promise<Blob> {
  const [{ pdf }, { default: CvPdf }] = await Promise.all([import('@react-pdf/renderer'), import('./CvPdf')])
  const photoUrl = new URL(asset(cv.photo), window.location.href).href
  return pdf(<CvPdf colors={colors} photoUrl={photoUrl} />).toBlob()
}

export async function downloadCvPdf(colors: PdfColors) {
  const blob = await generateCvPdf(colors)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = PDF_FILENAME
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
