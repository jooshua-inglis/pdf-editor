import type { PDFPage } from 'pdf-lib'
import type { PDFPageProxy } from 'pdfjs-dist'

export interface PageData {
    id: string
    number: number
    docTitle: string
    pageRenderer: PDFPageProxy
    page: PDFPage
}
